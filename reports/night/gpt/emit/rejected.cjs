const fs=require('fs'),assert=require('assert/strict')
function load(path){
 const s=fs.readFileSync(path,'utf8'),a=s.indexOf('  Fx.emit ='),b=s.indexOf('  /* ---------- flames:',a)
 assert(a>0&&b>a)
 return Function('const Math=Object.create(globalThis.Math);let seed=99;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);const G={smk:1,smkI:1},GY=4,PM=4200,Fx={parts:[]},pp={},at={},pg={};for(const k of "pcmv"){pp[k]=new Float32Array(4*PM);at[k]={_updateRange:{}}}'+s.slice(a,b)+'return {G,Fx,pp,state:()=>seed}')()
}
const pair=['base.js','game/fx.js'].map(load)
const inputs=Array.from({length:512},(_,i)=>Object.freeze({p:{x:i,y:2,z:-i},v:i%2?{x:1,y:2,z:3}:undefined,du:i%4===0?1:i%4===1?2:0,type:i%7===0?2:0,c:i%9?[.2,.4,.3]:[.9,.7,.6],s:i%5,a:i%13?i%4:undefined,gs:i%6,life:i%5,bounce:i%3===1}))
let drops=0,evictions=0,avoided=0
for(let f=0;f<100;f++){
 for(const p of pair){p.G.smk=[0,.2,.6,.99,1][f%5];p.G.smkI=f%3}
 for(const o of inputs){
  const n=pair[0].Fx.parts.length
  for(const p of pair)p.Fx.emit(o)
  const d=pair[0].Fx.parts.length-n
  if(d===0)drops++
  else{if(d<0)evictions++;if(o.du||(!o.type&&o.c[0]<=.7&&pair[0].G.smk<1))avoided++}
  assert.equal(pair[0].state(),pair[1].state())
  assert.deepStrictEqual(pair[0].Fx.parts.at(-1),pair[1].Fx.parts.at(-1))
 }
 for(const p of pair){p.Fx.stepParts(.03);p.Fx.fillParts({x:f,y:5,z:0})}
 assert.deepStrictEqual(pair[0].Fx.parts,pair[1].Fx.parts)
 for(const k in pair[0].pp)assert(Buffer.from(pair[0].pp[k].buffer).equals(Buffer.from(pair[1].pp[k].buffer)))
}
console.log(process.version,{attempts:51200,drops,evictions,avoided,diffs:0})
for(const kind of ['dust','mixed','ordinary']){
 const list=inputs.filter(o=>kind==='mixed'||(kind==='dust'?o.du:!o.du))
 function bench(p){
  p.G.smk=kind==='mixed'?.4:1;p.Fx.parts.length=0
  const t=performance.now()
  for(let i=0;i<51200;i++)p.Fx.emit(list[i%list.length])
  return +(performance.now()-t).toFixed(3)
 }
 pair.forEach(bench)
 console.log(kind,JSON.stringify(Array.from({length:8},(_,i)=>i%2?[...pair].reverse().map(bench).reverse():pair.map(bench))))
}
