const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
function source(root){const s=fs.readFileSync(path.join(root,'game/city.js'),'utf8'),a=s.indexOf('      const n = a.length / 5;',s.indexOf('    tb.forEach(')),b=s.indexOf('      nt += n;',a);assert.ok(a>=0&&b>a);return s.slice(a,b);}
const old=source(BASE),neo=source(DOT);
assert.notEqual(old,neo);
const base=fs.readFileSync(path.join(DOT,'game/base.js'),'utf8'),i=base.indexOf('const RNG ='),j=base.indexOf('/* ---------- sky',i),RNG=new Function(base.slice(i,j)+'return RNG;')();
const f=src=>new Function('a','R',src+'return {A,S};'),p=f(old),q=f(neo);
const input=(n,k)=>{let r=RNG(k),a=[];for(let i=0;i<n*5;i++)a.push((r()-.5)*4000);return a;};
let total=0,bytes=0;
for(const n of [0,1,2,47,1000,100000])for(const seed of [0,1,5,200,-1]){let a=input(n,seed),b=a.slice(),r=RNG(seed),s=RNG(seed),x=p(a,r),y=q(b,s);assert.deepEqual(a,b);assert.equal(r(),s());assert.ok(Buffer.from(x.A.buffer).equals(Buffer.from(y.A.buffer)));assert.ok(Buffer.from(x.S.buffer).equals(Buffer.from(y.S.buffer)));total+=n;bytes+=x.A.byteLength+x.S.byteLength;}
const cases=Array.from({length:400},(_,i)=>input(200+(i*31)%2000,i));
const run=f=>{const a=cases.map(c=>c.slice()),r=RNG(5),t=performance.now();for(const c of a)f(c,r);return performance.now()-t;};run(p);run(q);let oldMs=[],newMs=[];for(let i=0;i<6;i++){let a=i%2?run(q):run(p),b=i%2?run(p):run(q);oldMs.push(i%2?b:a);newMs.push(i%2?a:b)}console.log(JSON.stringify({trees:total,bytes,arraysAndRngIdentical:true,oldMs,newMs,pass:true}));;
