const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd();
function load(dir){const s=fs.readFileSync(path.join(dir,'game/shore.js'),'utf8');return new Function(s.slice(s.indexOf('    const sweep = (F, N) => {'),s.indexOf('    sweep(F, N);'))+'return sweep;')();}
const old=load(BASE),neo=load(DOT);let seed=747;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
function fixture(N,type){const f=new Float32Array(N*N).fill(99);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i;if(type===0?rnd()<.05:type===1?i<N/2+60*Math.sin(j/90):type===2?i>=N/2+60*Math.sin(j/90):type===3?true:false)f[o]=0;}return f;}
let cells=0;
for(const N of [1,2,17,75,768,3072])for(let type=0;type<5;type++){const a=fixture(N,type),b=a.slice();old(a,N);neo(b,N);assert.ok(Buffer.from(a.buffer).equals(Buffer.from(b.buffer)));cells+=N*N;}
const cases=[fixture(768,0),fixture(3072,1),fixture(3072,2)];
function run(f){const copies=cases.map(x=>x.slice()),start=performance.now();copies.forEach((x,i)=>f(x,i?3072:768));return performance.now()-start;}
run(old);run(neo);const oldMs=[],newMs=[];for(let i=0;i<5;i++){const a=i%2?run(neo):run(old),b=i%2?run(old):run(neo);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}
console.log(JSON.stringify({cells,bytewiseEqual:true,oldMs,newMs,pass:true}));
