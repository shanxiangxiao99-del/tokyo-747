// Offline only. From repository root: node reports/night/gpt/m8-negative/verify.cjs game/bldg.js
const assert=require('node:assert/strict'), fs=require('node:fs')
const src=fs.readFileSync(process.argv[2],'utf8')
const a=src.indexOf('const FR ='), b=src.indexOf('const roomLeft =',a)
assert(a>0 && b>a)
function meter(size){
 const seen=new Uint32Array(size)
 let epoch=0xfffffffe
 function enough(need,FR,fn,RQ,ra,rb,ST,queued){
  enough.reads=0
  if(!need)return true
  if(need>size||need>fn+(rb-ra+RQ.length)%RQ.length)return false
  epoch=(epoch+1)>>>0
  if(!epoch){seen.fill(0);epoch=1}
  while(fn){
   const i=FR[--fn];enough.reads++
   if(ST[i]!==0||seen[i]===epoch)continue
   seen[i]=epoch
   if(!--need)return true
  }
  while(ra!==rb){
   const i=RQ[ra];ra=(ra+1)%RQ.length;enough.reads++
   if(ST[i]!==3||queued[i]||seen[i]===epoch)continue
   seen[i]=epoch
   if(!--need)return true
  }
  return false
 }
 return enough
}
const c=src.indexOf('const queueCrack ='),d=src.indexOf('let head =',c)
assert(c>0&&d>c)
const setup=Function('MAXP','meter','assert',`
const ST=new Uint8Array(MAXP),crkQueued=new Uint8Array(MAXP),
 crkNext=new Int32Array(MAXP),crkPrev=new Int32Array(MAXP)
let crkFirst=-1,crkLast=-1
`+src.slice(c,d)+src.slice(a,b)+`
const check=meter(MAXP)
let rejected=Infinity,reads=0,hits=0
function test(n){
 if(n>=rejected){hits++;return false}
 const ok=check(n,FR,fn,RQ,ra,rb2,ST,crkQueued)
 reads+=check.reads
 if(!ok)rejected=n
 return ok
}
function oracle(n){
 const f=fn,r=ra,used=[]
 while(used.length<n){
  const i=slot();if(i<0)break
  used.push([i,ST[i]]);ST[i]=1
 }
 for(const [i,state] of used)ST[i]=state
 fn=f;ra=r
 return used.length===n
}
ST.fill(2);ST[0]=ST[1]=3;fn=0;rb2=RQ.length-1;RQ[0]=1
queueCrack(1)
for(let i=0;i<64;i++)assert.equal(test(2),false)
const repeated={reads,hits,withoutCache:64*rb2}
unqueueCrack(1)
assert.equal(oracle(2),true)
assert.equal(test(2),false) // stale refusal: same cursors
rejected=Infinity
assert.equal(test(2),true)
let seed=747
const rnd=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%n)
if(MAXP===31){
 for(let k=0;k<3000;k++){
  const i=rnd(MAXP)
  switch(rnd(7)){
   case 0:queueCrack(i);break
   case 1:unqueueCrack(i);rejected=Infinity;break
   case 2:ST[i]=3;RQ[rb2]=i;rb2=(rb2+1)%RQ.length;rejected=Infinity;break
   case 3:ST[i]=0;if(fn<MAXP)FR[fn++]=i;rejected=Infinity;break
   case 4:ST[i]=2;break
   case 5:{const j=slot();if(j>=0)ST[j]=1;break}
   case 6:if(k%101===0){refill();ST.fill(0);rejected=Infinity}break
  }
  for(const n of [1,2,8,15,rnd(32),0])assert.equal(test(n),oracle(n))
 }
}
return repeated
`)
console.log(setup(56000,meter,assert))
setup(31,meter,assert)
console.log('18000 stateful comparisons passed')
/*
M8 main 799a31e game/bldg.js 43ae5d3b9acce51cd4fb8922a80be77d2f1d5513
Node 24.24.0, 仅离线比较，未改游戏。原始输出：
{ reads: 223999, hits: 63, withoutCache: 14335936 }
18000 stateful comparisons passed
极端重复队列连续64次相同请求，withoutCache 为64乘单次记录数；非耗时。
只缓存拒绝下界，需求更小时重查。任何可能增加容量的变化均须作废缓存。
取消待碎裂后游标未变的反例为合成中间态，生产 kill 和碎裂循环紧接着改变状态，
未证明玩家触发。Bd.ST 对外暴露，未审完外部写入。建议仅在无状态变化的同步区间试用。
未测实机队列、性能、视觉、完整预检。*/
