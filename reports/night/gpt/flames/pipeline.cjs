const fs=require('fs'),assert=require('assert/strict')
function load(path,FM){
 const s=fs.readFileSync(path,'utf8')
 return Function('FM','const Fx={},fgm={},fat={},fa={},clamp=(x,a,b)=>Math.max(a,Math.min(x,b));for(const k of "pqs"){fa[k]=new Float32Array(4*FM);fat[k]={_updateRange:{}}}'+s.slice(s.indexOf('  const FL = [];'),s.indexOf('  Fx.flN ='))+'return {Fx,fgm,fat,fa,fillF}')(FM)
}
let count=0,total=0
for(const limit of [20,48,80]){
 const pair=['base.js','game/fx.js'].map(x=>load(x,limit))
 for(let i=0;i<400;i++){
 const cam={x:i%30,y:1,z:3}
 for(const p of pair){
 p.Fx.flSrc=[()=>{for(let j=0;j<i%201;j++)p.Fx.fire(j%9,4,j%10,1+j%6,3,j%13?.8:.01,j*.2,j%2?j:0,0,0)}]
 p.fillF(cam)
 }
 for(const k of ['fgm','fat','fa'])assert.deepStrictEqual(pair[0][k],pair[1][k])
 total+=pair[0].fgm.instanceCount;count++
 }
 console.log(limit,Array.from({length:6},(_,i)=>{
 function bench(p){const t=performance.now();for(let q=0;q<600;q++)p.fillF({x:q%5,y:1,z:0});return +(performance.now()-t).toFixed(2)}
 return i%2?[...pair].reverse().map(bench).reverse():pair.map(bench)
 }))
}
console.log({count,total,diffs:0})
