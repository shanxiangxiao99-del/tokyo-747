const fs=require('node:fs'), assert=require('node:assert/strict')
function load(path){
 const src=fs.readFileSync(path,'utf8')
 return Function('TPL','weigh',src.slice(src.indexOf('const span ='),src.indexOf('const body ='))+';return span')
}
const versions=['original','game/fall.js'].map(load)
let seed=747
const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>8)%n)
function fixture(n){
 const F={},other={}
 const T=Array.from({length:n},(_,i)=>({i,L:Array.from({length:rand(7)},()=>({F:rand(4)?other:F,a:rand(100)}))}))
 return {F,T}
}
for(let k=0;k<5000;k++){
 const x=fixture(rand(65))
 const results=versions.map(build=>{
  const {F,T}=structuredClone(x)
  let calls=0
  build(T,f=>{assert.equal(f,F);assert.equal(f.dirty,1);calls++})(F)
  assert.equal(calls,1)
  for(const g of T)for(const s of g.L)assert.equal(s.g,s.F===F?g:undefined)
  return [F.tp?.j,F.tp?.L.map(s=>[s.g.i,s.g.L.indexOf(s)])]
 })
 assert.deepEqual(...results)
}
console.log('5000 passed',process.version)
for(const n of [1,8,32]){
 const {F,T}=fixture(n), times=[[],[]]
 const run=versions.map(v=>v(T,()=>{}))
 for(let r=0;r<12;r++)for(const i of [r%2,1-r%2]){
 const t=performance.now()
 for(let k=0;k<30000;k++)run[i](F)
 if(r>=3)times[i].push(performance.now()-t)
 }
 console.log(n,'bodies, matches',F.tp?.L.length||0,'median ms per 30000 baseline / patch',times.map(a=>a.sort((a,b)=>a-b)[4]))
}
