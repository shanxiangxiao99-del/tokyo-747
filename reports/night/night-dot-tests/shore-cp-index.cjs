const fs=require('fs'),assert=require('node:assert/strict'),{performance}=require('perf_hooks');
const path=require('node:path'),{execFileSync}=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
function source(s){const a=s.indexOf('  const C = 64'),b=s.indexOf('  So.free =',a);assert.ok(a>=0&&b>a);return s.slice(a,b)}
const old=source(execFileSync('git',['-C',DOT,'show','ebd31942a3115dbcf5a49dc3f9004a328571edf2:game/shore.js'],{encoding:'utf8'})),neo=source(fs.readFileSync(path.join(DOT,'game/shore.js'),'utf8')),base=source(fs.readFileSync(path.join(BASE,'game/shore.js'),'utf8'));
assert.notEqual(old,neo);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,hashI=(i,j,k)=>{let n=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(k|0,974634777);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
const build=s=>new Function('HS','HX','So','clamp','mix','hashI',s+'return {off,set:(a,b)=>{W=a; W2=b;},LT,grid:typeof CP_GRID==="undefined"?null:CP_GRID};')(49152,-25076,{},clamp,mix,hashI);
const N=768,weights=()=>{const a=new Float32Array(N*N),b=new Float32Array(N*N);for(let j=0,o=0;j<N;j++)for(let i=0;i<N;i++,o++){a[o]=(Math.sin(i*.08)*Math.cos(j*.07)+1)*.5;b[o]=Math.cos(i*.08)*.5+.5;}return [a,b]};let state=123;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2**32);
const random=Array.from({length:80000},()=>[(rnd()-.5)*57000,(rnd()-.5)*57000]);
const dense=Array.from({length:160000},(_,i)=>[-2400+(i%400)*8,-1900+Math.floor(i/400)*8]),region=Array.from({length:80000},()=>[-2500+rnd()*9500,-2000+rnd()*8500]),points=[...random,...dense,...region];for(const ox of [-2500,-1988,0,6999.999999,7000])for(const oz of [-2000,-1488,0,6499.999999,6500])points.push([ox,oz]);
let checks=0;function warp(f,x,z){let e=f.off(x,z);for(let q=0;q<5;q++)e=f.off(x-e[0],z-e[1]);return e;}
const w=weights(),p=build(old),q=build(neo),r=build(base);p.set(...w);q.set(...w);r.set(...w);
for(const [x,z] of points){let a=warp(p,x,z),b=warp(q,x,z),c=warp(r,x,z);assert.ok(Object.is(a[0],b[0])&&Object.is(a[1],b[1])&&Object.is(a[0],c[0])&&Object.is(a[1],c[1]),'offset changed');checks++;}
for(let k=0;k<p.LT.length;k++){const v=p.LT[k],w=q.LT[k];if(!v){assert.equal(w,undefined);continue;}assert.equal(v.length,w.length);for(let i=0;i<v.length;i++){if(!v[i])assert.equal(w[i],undefined);else assert.ok(Buffer.from(v[i].buffer).equals(Buffer.from(w[i].buffer)));}}
function run(f,points){f.LT.length=0;const t=performance.now();for(const [x,z] of points)warp(f,x,z);return performance.now()-t;}
const measure=points=>{run(p,points);run(q,points);let oldMs=[],newMs=[];for(let i=0;i<6;i++){let a=i%2?run(q,points):run(p,points),b=i%2?run(p,points):run(q,points);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}return {oldMs,newMs}};
console.log(JSON.stringify({checks,offsetAndCacheIdentical:true,gridCells:q.grid.length,gridReferences:q.grid.reduce((n,c)=>n+c.length,0),dense:measure(dense),region:measure(region),random:measure(random),pass:true}));;
