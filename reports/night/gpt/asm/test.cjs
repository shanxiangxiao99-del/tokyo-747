const fs=require('node:fs'),assert=require('node:assert/strict');
function compile(path){
 const s=fs.readFileSync(path,'utf8');
 const joint=s.slice(s.indexOf('  const joint ='),s.indexOf('  Wr.make ='));
 const asm=s.slice(s.indexOf('  let asT ='),s.indexOf('  /* ---------- the air:'));
 const ready=s.includes('b.asmLinks = [];')?'b.asmLinks=[];':'';
 return Function('const Wr={t:0,J:[],B:[]},THREE={Quaternion:class{}}, V3=(...p)=>p;'+joint+asm+'return {Wr,add(b){'+ready+'Wr.B.push(b)},edge(i,j){joint(Wr.B[i],Wr.B[j],[0,0,0],1,1)}}')
}
const builds=['base.js','game/wreck.js'].map(compile);
let seed=12345;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function make(n,e){
 const pair=builds.map(f=>f());
 for(let i=0;i<n;i++){const m=10**(rng()*8-2);for(const p of pair)p.add({on:true,m})}
 for(let i=0;i<e;i++){let a=i<n-1?i:rng()*n|0,b=i<n-1?i+1:rng()*n|0;for(const p of pair)p.edge(a,b)}
 return pair.map(p=>p.Wr)
}
let count=0;
for(let i=1;i<=250;i++){
 const pair=make(1+i%80,i%135);
 for(let t=0;t<20;t++){
  for(const key of ['B','J'])for(let j=0;j<pair[0][key].length;j++){
   const enabled=t===0||t===19||(t!==10&&rng()>t/22);
   for(const w of pair)w[key][j].on=enabled
  }
  const states=pair.map(w=>{w.t++;return [w.B.map(b=>w.asm(b)),w.am,w.B.map(b=>b.as)]});
  assert.deepEqual(states[0],states[1]);count++
 }
}
console.log({count,diffs:0});
let sum=0;
for(const n of [45,90]){
 const pair=make(n,n+4);
 function run(w){let start=performance.now();for(let i=0;i<20000;i++){w.t++;w.J[i%w.J.length].on=!!(i&1);sum+=w.asm(w.B[i%n])}return +(performance.now()-start).toFixed(2)}
 pair.forEach(run);
 console.log(n,Array.from({length:6},(_,i)=>i%2?[...pair].reverse().map(run).reverse():pair.map(run)))
}
console.log(sum)
