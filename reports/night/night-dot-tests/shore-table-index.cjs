const fs=require('fs'),assert=require('node:assert/strict'),{performance}=require('perf_hooks');
const path=require('node:path'),{execFileSync}=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
function source(s){const a=s.indexOf('  const C = 64'),b=s.indexOf('  /* A 15 by 15',a); const end=b<0?s.indexOf('  So.free =',a)+s.slice(s.indexOf('  So.free =',a)).indexOf(';')+1:b;assert.ok(a>=0&&end>a);return s.slice(a,end)}
const old=source(execFileSync('git',['-C',DOT,'show','8b18401277745779a782c5ed05af8b71cec2223b:game/shore.js'],{encoding:'utf8'})),neo=source(fs.readFileSync(path.join(DOT,'game/shore.js'),'utf8')),base=source(fs.readFileSync(path.join(BASE,'game/shore.js'),'utf8'));assert.notEqual(old,neo);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,hashI=(i,j,k)=>{let n=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(k|0,974634777);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
const build=s=>new Function('HS','HX','So','clamp','mix','hashI',s+'return {off,set:(a,b)=>{W=a; W2=b;},LT,free:So.free};')(49152,-25076,{},clamp,mix,hashI);
const N=768,weights=type=>{const a=new Float32Array(N*N),b=new Float32Array(N*N);for(let j=0,o=0;j<N;j++)for(let i=0;i<N;i++,o++){a[o]=type===0?(Math.sin(i*.08)*Math.cos(j*.07)+1)*.5:type===1?(i%11<3?.005:0):0;b[o]=type===0?Math.cos(i*.08)*.5+.5:type===1?.4:0;}return [a,b]};let state=123;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2**32);
const random=Array.from({length:50000},()=>[(rnd()-.5)*57000,(rnd()-.5)*57000]);for(const x of [-30000,-25076,0,24076,30000])for(const z of [-30000,-25076,0,24076,30000])random.push([x,z]);
const dense=Array.from({length:120000},(_,i)=>[-19000+(i%400)*8,-8000+Math.floor(i/400)*8]),points=[...random,...dense];
let checks=0;
function warp(f,x,z){let e=f.off(x,z);for(let q=0;q<5;q++)e=f.off(x-e[0],z-e[1]);return e;}
for(let k=0;k<4;k++){let w=k===3?[null,null]:weights(k),p=build(old),q=build(neo),r=build(base);p.set(...w);q.set(...w);r.set(...w);for(const [x,z] of points){let a=warp(p,x,z),b=warp(q,x,z),c=warp(r,x,z);assert.ok(Object.is(a[0],b[0])&&Object.is(a[1],b[1])&&Object.is(a[0],c[0])&&Object.is(a[1],c[1]),'offset changed');checks++;}for(const [k,v] of p.LT){const w=q.LT[k];assert.equal(v.length,w.length);for(let i=0;i<v.length;i++){if(!v[i])assert.equal(w[i],undefined);else assert.ok(Buffer.from(v[i].buffer).equals(Buffer.from(w[i].buffer)));}}}
const cases=[weights(0),weights(1),weights(2)],x=build(old),y=build(neo);
const freeCases=[x,y];for(const f of freeCases){f.set(...weights(0));warp(f,1,1);assert.equal(f.free(),undefined);assert.equal(Array.isArray(f.LT)?f.LT.length:f.LT.size,0);}

function run(f,points){let t=performance.now();for(const w of cases){if(Array.isArray(f.LT))f.LT.length=0;else f.LT.clear();f.set(...w);for(const [x,z] of points)warp(f,x,z);}return performance.now()-t;}
const measure=points=>{run(x,points);run(y,points);let oldMs=[],newMs=[];for(let i=0;i<6;i++){let a=i%2?run(y,points):run(x,points),b=i%2?run(x,points):run(y,points);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}return {oldMs,newMs}};
console.log(JSON.stringify({checks,offsetAndCacheIdentical:true,freeClears:true,dense:measure(dense),random:measure(random),pass:true}));;
