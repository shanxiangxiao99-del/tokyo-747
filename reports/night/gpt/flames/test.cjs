const fs=require('fs'),assert=require('assert/strict')
function build(path){
 const s=fs.readFileSync(path,'utf8'),a=s.indexOf('  const FL = [];'),b=s.indexOf('  const fillF =',a)
 assert(a>0&&b>a)
 return Function('const Fx={},clamp=(v,l,h)=>Math.max(l,Math.min(v,h));'+s.slice(a,b)+'return {fire:Fx.fire,list:FL}')()
}
const pair=['base.js','game/fx.js'].map(build)
let seed=13;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
let n=0
for(let i=0;i<100000;i++){
 const args=[rnd()*50,rnd(),rnd(),i%99?rnd()*6:0,rnd()*10,i%17?rnd():.01,rnd()*8-4]
 if(i%3===1)args.push(-0,0,0)
 if(i%3===2)args.push(rnd()*200-100,rnd()*100,rnd()*100)
 for(const p of pair){p.list.length=0;p.fire(...args)}
 assert.deepStrictEqual(pair[0].list,pair[1].list);n+=pair[0].list.length
}
console.log({cases:100000,accepted:n,diffs:0})
let checksum=0
function run(p,mode){
 const t=performance.now()
 for(let i=0;i<200000;i++){
 p.list.length=0
 if(mode===0||(mode===1&&i%2))p.fire(i,0,1,3,4,.5,1)
 else p.fire(i,0,1,3,4,.5,1,i%70,4,5)
 checksum+=p.list[0][3]
 }
 return +(performance.now()-t).toFixed(2)
}
for(let m=0;m<3;m++){
 for(const p of pair)run(p,m)
 console.log(['fixed','mixed','moving'][m],JSON.stringify(Array.from({length:8},(_,i)=>i%2?[...pair].reverse().map(p=>run(p,m)).reverse():pair.map(p=>run(p,m)))))
}
console.log(checksum)
