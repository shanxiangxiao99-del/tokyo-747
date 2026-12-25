const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',DOT=process.env.NIGHT_DOT||process.cwd();
function load(dir){const s=fs.readFileSync(path.join(dir,'game/street.js'),'utf8'),a=s.indexOf('    TN.length = 0;',s.indexOf('  const gather =')),b=s.indexOf('    for (const P of L)\n      P.trees',a);return new Function('City','TN','x','z','RT0',s.slice(a,b));}
const old=load(BASE),neo=load(DOT),City={trees:[]};let seed=420;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
for(let i=0;i<1450;i++){const cx=(i%40-20)*1024,cz=(Math.floor(i/40)-20)*1024,n=30+i%211,A=new Float32Array(n*4),S=new Float32Array(n);for(let j=0;j<n;j++){A.set([cx+rnd()*1024-512,cz+rnd()*1024-512,j%17?rnd()*10+1:-1,rnd()*6],j*4);S[j]=rnd();}City.trees.push({cx,cz,n,m:{geometry:{attributes:{iA:{array:A},iS:{array:S}}}}});}
const points=Array.from({length:2000},(_,i)=>[Math.sin(i*.017)*17000,Math.cos(i*.023)*17000,i%2?170:300]);points.push([0,0,0],[0,0,300],[1024*.72+300,0,300]);
let hits=0;const a=[],b=[];for(const [x,z,r] of points){old(City,a,x,z,r);neo(City,b,x,z,r);assert.deepStrictEqual(a,b);hits+=a.length;}
function run(f){const start=performance.now();for(const [x,z,r] of points)f(City,a,x,z,r);return performance.now()-start;}
const oldMs=[],newMs=[];for(let i=0;i<6;i++){const a=i%2?run(neo):run(old),b=i%2?run(old):run(neo);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}
console.log(JSON.stringify({queries:points.length,groups:City.trees.length,hits,identical:true,oldMs,newMs,pass:true}));
