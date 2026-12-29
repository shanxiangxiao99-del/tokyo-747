#!/bin/bash
# a test copy with timers inside the steps that stumble; the working copy stays as it is
set -e; cd /home/claude/base/game; mkdir -p /tmp/keep; cp fall.js bldg.js /tmp/keep/
python3 - <<'P'
import re
D="const $=(k,f)=>{const t=performance.now(),r=f(),d=performance.now()-t;const P=(window.PF??={});P[k]=(P[k]||0)+d;return r};\n"
s=open('fall.js').read(); i=s.index("  Fw.step = (dt) => {"); a,b=s[:i],s[i:]; j=b.index("  /* a house that is far behind"); st,rest=b[:j],b[j:]
for x,k in [("bodyStep(g, dt);","body"),("riders(g);","riders"),("after(F, F.sd, F.br);","afterW"),("foot(F);","foot"),("loads(F, Math.max(e, dt));","loads"),("tear(F);","tear"),("Fw.touch(T);","touch"),("send(F, dt);","send"),("after(F, dt, move(F, dt));","move"),("rest(F);","rest"),("lose(F);","lose"),("refresh(F);","refresh")]:
    assert x in st,x; st=st.replace(x,"$('Fw/%s',()=>%s);"%(k,x[:-1]))
open('fall.js','w').write(D+a+st+rest)
s=open('bldg.js').read(); i=s.index("  Bd.step = (dt) => {"); a,b=s[:i],s[i:]
for x,k in [("trim();","trim"),("Md.step(dt);","Md"),("hang();","hang"),("thin();","thin"),("Bd.follow(S.pos.x, S.pos.z);","follow"),("Bd.open(B, c);","open")]:
    assert x in b,x; b=b.replace(x,"$('Bd/%s',()=>%s);"%(k,x[:-1]),1)
open('bldg.js','w').write(D.replace('const $','window.$')+a+b)
s=open('fall.js').read(); open('fall.js','w').write(s.replace(D,"",1))
P
grep -n "^window.\\$" bldg.js | head -2 | cut -c1-60
node --check fall.js; node --check bldg.js
bash /home/claude/pushtest.sh 2>&1 | tail -1; cp /tmp/keep/fall.js /tmp/keep/bldg.js .; git status --short
