const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{performance}=require('node:perf_hooks');
const BASE=process.env.NIGHT_BASE||'/tmp/night-base',DOT=process.env.NIGHT_DOT||process.cwd();
const HX=-25076,CH=1024,CN=48,GY=4;
function load(dir,grid,px){
 const s=fs.readFileSync(path.join(dir,'game/city.js'),'utf8'),a=s.indexOf('  const cache = new Map(),'),b=s.indexOf('  City.hit =',a);
 const City={grid,px};new Function('City','HX','CH','CN','GY',s.slice(a,b))(City,HX,CH,CN,GY);return City;
}
let seed=747;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const grid=[],groups=[];
function group(n,x,z){const A=new Float32Array(n*4),B=new Float32Array(n*4),Y=new Float32Array(n);for(let k=0;k<n;k++){
 const o=k*4;A[o]=x+rnd()*1024;A[o+1]=z+rnd()*1024;A[o+2]=5+rnd()*130;A[o+3]=5+rnd()*130;
 B[o]=2+rnd()*180;B[o+1]=rnd()*Math.PI;B[o+2]=rnd();B[o+3]=rnd()*9;Y[k]=k%3===0?4:4+rnd()*40;
}return {A,B,Y,n};}
for(let j=4;j<12;j++)for(let i=4;i<12;i++){const r=group(600,HX+i*CH,HX+j*CH);grid[j*CN+i]=[r];groups.push(r);}
const px=group(25,HX+7*CH,HX+8*CH),a=load(BASE,grid,px),b=load(DOT,grid,px);
const queries=Array.from({length:16000},()=>[HX+4*CH+rnd()*8*CH,HX+4*CH+rnd()*8*CH]);
let checked=0,hides=0,restores=0;
for(let i=0;i<queries.length;i++){
 if(i%71===0){const r=groups[i%groups.length],k=i%r.n,w=r.A[k*4+2];r.A[k*4+2]=0;const q=[r.A[k*4],r.A[k*4+1]];
  for(const c of [a,b])c.fresh();assert.deepStrictEqual(a.near(...q),b.near(...q));hides++;
  r.A[k*4+2]=w;for(const c of [a,b])c.fresh();assert.deepStrictEqual(a.near(...q),b.near(...q));restores++;
 }
 if(i%503===0){px.A[0]+=100;for(const c of[a,b])c.fresh();}
 assert.deepStrictEqual(a.near(...queries[i]),b.near(...queries[i]));checked++;
}
function timed(c){c.fresh();const t=performance.now();let sum=0;for(const q of queries)sum+=c.near(...q).length;return [performance.now()-t,sum]}
let oldMs=[],newMs=[];
for(let i=0;i<5;i++){const x=i%2?timed(b):timed(a),y=i%2?timed(a):timed(b);assert.equal(x[1],y[1]);oldMs.push(i%2?y[0]:x[0]);newMs.push(i%2?x[0]:y[0]);}
console.log(JSON.stringify({queries:checked,hides,restores,oldMs,newMs,orderAndValuesEqual:true,pass:true}));
