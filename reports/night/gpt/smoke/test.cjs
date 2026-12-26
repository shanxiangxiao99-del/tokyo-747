const fs=require('fs'), assert=require('assert/strict')
function load(path){
 const s=fs.readFileSync(path,'utf8'),a=s.indexOf('  Fx.stepParts ='),b=s.indexOf('  /* ---------- flames:',a)
 assert(a>0&&b>a)
 return Function('const GY=4,Fx={parts:[]},pg={},pp={},at={};for(const k of "pcmv"){pp[k]=new Float32Array(4200*4);at[k]={_updateRange:{}}}'+s.slice(a,b)+'return {Fx,pp,pg,at}')()
}
const pair=['base.js','game/fx.js'].map(load)
let seed=3;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function reset(n){
 const list=Array.from({length:n},(_,id)=>({id,x:id%5?rnd()*80:3,y:4,z:3,vx:rnd(),vy:-5,vz:2,g:id%2,d:1,b:2,r:1,s:1,k:id%5,t:0,l:1+rnd()*4,gs:1,w:1,st:0,q:1,c:[1,0,.2],a:.4}))
 for(const p of pair)p.Fx.parts=list.map(q=>({...q}))
}
let entries=0
for(let i=0;i<400;i++){
 if(i%50===0)reset([0,1,15,200,4200,800,2000,4200][i/50])
 for(const {Fx} of pair){
 if(i===385)Fx.parts[1].x=NaN
 if(i%3===1)Fx.stepParts(.08)
 Fx.fillParts({x:Math.floor(i/5),y:1,z:2})}
 const [a,b]=pair;assert.deepEqual(a.Fx.parts.map(p=>p.id),b.Fx.parts.map(p=>p.id));entries+=a.Fx.parts.length
 for(const k in a.pp)assert(Buffer.from(a.pp[k].buffer).equals(Buffer.from(b.pp[k].buffer)))
 assert.deepEqual(a.pg,b.pg);assert.deepEqual(a.at,b.at)
}
console.log({frames:400,entries,diffs:0})
for(const moving of [false,true]){
 reset(4200)
 function run({Fx}){resetLocal(Fx);const t=performance.now();for(let i=0;i<100;i++){if(moving)Fx.stepParts(.005);Fx.fillParts({x:moving?i*.1:0,y:1,z:2})}return +(performance.now()-t).toFixed(2)}
 const initial=pair[0].Fx.parts.map(p=>({...p}))
 function resetLocal(Fx){Fx.parts=initial.map(p=>({...p}))}
 pair.forEach(run)
 console.log({moving,pairs:Array.from({length:6},(_,i)=>i%2?[...pair].reverse().map(run).reverse():pair.map(run))})
}
