const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process'),{performance}=require('node:perf_hooks');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',THREE=require(path.join(DOT,'game/three.min.js'));
const old=cp.execFileSync('git',['-C',DOT,'show','284f9a78f031de0cb599fbfabc7ca621560f95fa:game/base.js'],{encoding:'utf8'});
const neo=fs.readFileSync(path.join(DOT,'game/base.js'),'utf8'),base=fs.readFileSync(path.join(BASE,'game/base.js'),'utf8');
const clamp=(v,a,b)=>v<a?a:v>b?b:v, mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}, DEG=Math.PI/180;
function table(s){const a=s.indexOf('  const S = G.sky,'),b=s.indexOf('  S.compute =',a);return new Function('G','ss',s.slice(a,b)+'return airColumns;')({sky:{}},ss);}
function sky(s){const a=s.indexOf('G.sky = {'),b=s.indexOf('/* tiling 2D noise:',a),G={};new Function('G','THREE','clamp','mix','ss','DEG',s.slice(a,b))(G,THREE,clamp,mix,ss,DEG);return G.sky;}
const a=table(old)(),b=table(neo)(); assert.ok(Buffer.from(a.buffer).equals(Buffer.from(b.buffer)));
const sa=sky(old),sb=sky(neo),sc=sky(base),w=fs.readFileSync(path.join(BASE,'game/wild.js'),'utf8'),start=w.indexOf('    lid = (o)'),end=w.indexOf('  for (const k in SKY)',start),wild=new Function('const '+w.slice(start,end)+'return Object.values(SKY).flat();')();
let words=0,cases=[...sa.presets,...wild];for(const p of cases){const x=sa.compute(p),y=sb.compute(p),z=sc.compute(p);assert.deepStrictEqual(x,y);assert.deepStrictEqual(z,y);words+=y.h16.length;}
const time=s=>{const f=table(s),t=performance.now();f();return performance.now()-t};
for(let i=0;i<3;i++){time(old);time(neo)}
let oldMs=[],newMs=[];for(let i=0;i<12;i++){const x=i%2?time(neo):time(old),y=i%2?time(old):time(neo);oldMs.push(i%2?y:x);newMs.push(i%2?x:y);}
console.log(JSON.stringify({tableBytes:a.byteLength,cases:cases.length,words,bytewiseEqual:true,allLightArraysIdentical:true,oldMs,newMs,pass:true}));
