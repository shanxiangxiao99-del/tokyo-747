const fs=require('node:fs'),assert=require('node:assert/strict')
const funcs=['original','game/fall.js'].map(path=>{
 const s=fs.readFileSync(path,'utf8')
 return Function('mCell',s.slice(s.indexOf('const tiers ='),s.indexOf('/* mass of every corner'))+';return tierW')
})
let seed=747
const rnd=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>8)%n)
function make(n){
 const grp=[]
 for(let i=0;i<n;i++)grp.push({i,grp,on:i?grp[rnd(i)]:null,left:rnd(10),mass:rnd(1000)/31})
 return grp[0]
}
for(let i=0;i<5000;i++){
 const root=make(1+rnd(50))
 const results=funcs.map(build=>{
 const trace=[]
 const weight=build(t=>{trace.push(t.i);return t.mass})(root)
 return [weight,trace]
 })
 assert.deepEqual(...results)
}
console.log('5000 passed',process.version)
for(const n of [1,8,32]){
 const root=make(n)
 for(const t of root.grp)t.left=1
 const runs=funcs.map(build=>build(t=>t.mass)),times=[[],[]]
 let sum=0
 for(let r=0;r<12;r++)for(const i of [r%2,1-r%2]){
 const start=performance.now()
 for(let k=0;k<10000;k++)sum+=runs[i](root)
 if(r>=3)times[i].push(performance.now()-start)
 }
 console.log(n,'median ms per 10000 old/new',times.map(a=>a.sort((a,b)=>a-b)[4]),sum)
}
