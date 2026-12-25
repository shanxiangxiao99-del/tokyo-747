const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd(),SN=58,SC=820,SX=-20000;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
let seed=83;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const seeds=new Float32Array(SN*SN*4);for(let j=0;j<SN;j++)for(let i=0;i<SN;i++){const o=(j*SN+i)*4;seeds[o]=SX+(i+.1+rnd()*.8)*SC;seeds[o+1]=SX+(j+.1+rnd()*.8)*SC;seeds[o+2]=rnd()*3-.5;seeds[o+3]=rnd();}
function load(dir){const s=fs.readFileSync(path.join(dir,'game/city.js'),'utf8'),a=s.indexOf('  City.plan = (si, sj) => {'),b=s.indexOf('  let mask, MN;',a),City={cls:()=>1};new Function('City','seeds','SN','ss',s.slice(a,b))(City,seeds,SN,ss);return City.plan;}
const old=load(BASE),neo=load(DOT),pairs=[];for(let i=0;i<1500;i++){const x=i%SN,z=Math.floor(i/SN),a=old(x,z),b=neo(x,z);assert.deepEqual(a.nb,b.nb);pairs.push([a,b]);}
const samples=Array.from({length:300},()=>[(rnd()-.5)*1500,(rnd()-.5)*1500,8+rnd()*40]);
let checks=0,matched=0;
for(const [a,b] of pairs)for(const [x,z,l] of samples){const d=a.edge(x,z);assert.equal(d,b.edge(x,z));assert.equal(d<l,b.edgeLess(x,z,l));assert.equal(d>l,b.edgeGreater(x,z,l));assert.equal(false,b.edgeLess(x,z,d));assert.equal(false,b.edgeGreater(x,z,d));matched+=+(d<l);checks++;}

const run=(n,greater)=>{const start=performance.now();let count=0;for(const pair of pairs){const p=pair[n];for(const [x,z,l] of samples)count+=greater?(n?+p.edgeGreater(x,z,l):+(p.edge(x,z)>l)):(n?+p.edgeLess(x,z,l):+(p.edge(x,z)<l));}return [performance.now()-start,count];};
function bench(greater){const oldMs=[],newMs=[];for(let i=0;i<6;i++){const a=i%2?run(1,greater):run(0,greater),b=i%2?run(0,greater):run(1,greater);assert.equal(a[1],b[1]);oldMs.push((i%2?b:a)[0]);newMs.push((i%2?a:b)[0]);}return {oldMs,newMs};}
console.log(JSON.stringify({checks,matched,strictPredicatesEqual:true,less:bench(false),greater:bench(true),pass:true}));
