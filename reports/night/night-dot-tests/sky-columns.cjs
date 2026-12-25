const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)},DEG=Math.PI/180;
function load(dir){const s=fs.readFileSync(path.join(dir,'game/base.js'),'utf8'),a=s.indexOf('G.sky = {'),b=s.indexOf('/* tiling 2D noise:',a),G={};new Function('G','THREE','clamp','mix','ss','DEG',s.slice(a,b))(G,THREE,clamp,mix,ss,DEG);return G.sky;}
const a=load(BASE),b=load(DOT);const w=fs.readFileSync(path.join(BASE,'game/wild.js'),'utf8'),start=w.indexOf('    lid = (o)'),end=w.indexOf('  for (const k in SKY)',start),wild=new Function('const '+w.slice(start,end)+'return Object.values(SKY).flat();')();const cases=[...a.presets,...wild];
let words=0;
for(const p of cases){const x=a.compute(p),y=b.compute(p);assert.ok(Buffer.from(x.h16.buffer).equals(Buffer.from(y.h16.buffer)));assert.deepStrictEqual(x.sun,y.sun);assert.deepStrictEqual(x.amb,y.amb);assert.deepStrictEqual(x.side,y.side);words+=x.h16.length;}
const groups=[cases.filter(p=>p.rain||p.lid),cases.filter(p=>!(p.rain||p.lid))],results=[];
const PREV=process.env.NIGHT_PREV||BASE,prev=load(PREV);for(const p of cases){const x=prev.compute(p),y=b.compute(p);assert.ok(Buffer.from(x.h16.buffer).equals(Buffer.from(y.h16.buffer)));assert.deepStrictEqual(x.sun,y.sun);assert.deepStrictEqual(x.amb,y.amb);assert.deepStrictEqual(x.side,y.side);}
function run(s,ps){const start=performance.now();for(const p of ps)s.compute(p);return performance.now()-start;}
for(const ps of groups){run(prev,ps);run(b,ps);const oldMs=[],newMs=[];for(let i=0;i<5;i++){const x=i%2?run(b,ps):run(prev,ps),y=i%2?run(prev,ps):run(b,ps);oldMs.push(i%2?y:x);newMs.push(i%2?x:y);}results.push({cases:ps.length,oldMs,newMs});}
console.log(JSON.stringify({cases:cases.length,words,comparisonImmediatePrevious:PREV!==BASE,floatArraysIdentical:true,bytewiseEqual:true,overcast:results[0],clear:results[1],pass:true}));
