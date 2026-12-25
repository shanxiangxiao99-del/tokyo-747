const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd();
const s=fs.readFileSync(path.join(BASE,'game/shore.js'),'utf8'),a=s.indexOf('    const near = new Uint8Array(N * N);'),b=s.indexOf('    const at =',a);
const old=new Function('kind','W','N',s.slice(a,b)+'return near;');
const t=fs.readFileSync(path.join(DOT,'game/shore.js'),'utf8'),neo=new Function(t.slice(t.indexOf('  const nearMask ='),t.indexOf('  So.make ='))+'return nearMask;')();
let seed=239;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
function fixture(N,type){const kind=new Uint8Array(N*N),W=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i;kind[o]=type===0?(rnd()*4)|0:type===1?(i<N/2+20*Math.sin(j/30)?1:2):type===2?1:type===3?2:0;W[o]=rnd()<.15?0:rnd()<.02?NaN:rnd()<.02?.004:1;}return {kind,W,N};}
let cells=0,marked=0;
for(const N of [0,1,14,15,16,23,64,128,768])for(let type=0;type<5;type++){const {kind,W}=fixture(N,type);const a=old(kind,W,N),b=neo(kind,W,N);assert.ok(Buffer.from(a).equals(Buffer.from(b)));cells+=a.length;marked+=a.reduce((n,v)=>n+v,0);}
const cases=[fixture(768,0),fixture(768,1),fixture(768,2),fixture(768,3)];
function run(f){const start=performance.now();for(const {kind,W,N} of cases)f(kind,W,N);return performance.now()-start;}
run(old);run(neo);const oldMs=[],newMs=[];for(let i=0;i<5;i++){const a=i%2?run(neo):run(old),b=i%2?run(old):run(neo);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}
console.log(JSON.stringify({cells,marked,bytewiseEqual:true,oldMs,newMs,pass:true}));
