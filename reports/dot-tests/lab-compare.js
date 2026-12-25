const BASE = process.env.TOKYO_BASE || '/tmp/tokyo-base', DOT = process.env.TOKYO_DOT || process.cwd();
const fs=require('node:fs'),assert=require('node:assert/strict');
function run(path){
 const s=fs.readFileSync(path,'utf8'),code=s.slice(s.indexOf('  const prof ='),s.indexOf('  const top ='));
 let t=0,parts={X:{a(n){t+=2;if(n===2)parts.X.b(n-1);else if(n===1)parts.X.a(0);t+=3;return n+4;},b(n){t+=7;parts.X.a(n);t+=11;return n;}}};
 const o=new Function('parts','now',code+'\nreturn {prof,profile}')(parts,()=>t);
 o.profile(true);const result=parts.X.a(2);o.profile(false);
 return {result,t,counts:o.prof.now};
}
const old=run(BASE + '/game/lab.js'),neo=run(DOT + '/game/lab.js');
assert.equal(old.result,neo.result);assert.equal(old.t,neo.t);for(const k of Object.keys(old.counts))assert.deepStrictEqual(old.counts[k].slice(1),neo.counts[k].slice(1));
assert.equal(neo.counts['X.a'][0],neo.t);
const s=fs.readFileSync(DOT + '/game/lab.js','utf8');assert.match(s,/buildings\(true, 47, 8\)/);assert.match(s,/buildings\(false, 47, 6\)/);
console.log(JSON.stringify({old,neo,buildingTargets:47,pass:true}));
