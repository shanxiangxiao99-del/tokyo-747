const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const DOT=process.env.NIGHT_DOT||process.cwd(),s=fs.readFileSync(path.join(DOT,'game/lab.js'),'utf8'),a=s.indexOf('  const parts = {};'),b=s.indexOf('  const top =',a);
let t=0;const now=()=>t,Ax={tend(){t+=5;},fly(){t+=7;this.tend();t+=3;},other(){t+=2;}},Lv={step(){t+=4;Ax.fly();Ax.other();t+=1;}},orig={fly:Ax.fly,tend:Ax.tend,other:Ax.other,step:Lv.step};
const {profile,prof}=new Function('Ax','Lv','now',s.slice(a,b)+'return {profile,prof};')(Ax,Lv,now);
profile(true);Lv.step();assert.deepStrictEqual(prof.now['Ax.tend'],[5,5,1]);assert.deepStrictEqual(prof.now['Ax.fly'],[15,10,1]);assert.deepStrictEqual(prof.now['Lv.step'],[22,7,1]);assert.equal(Ax.other,orig.other);profile(false);for(const k of ['fly','tend','other'])assert.equal(Ax[k],orig[k]);assert.equal(Lv.step,orig.step);
console.log(JSON.stringify({profile:prof.now,otherUnwrapped:true,restored:true,pass:true}));
