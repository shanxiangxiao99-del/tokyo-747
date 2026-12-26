// Offline only. From repository root: node reports/night/gpt/m8-early/verify.cjs game/bldg.js
const assert=require('node:assert/strict'), fs=require('node:fs')
const src=fs.readFileSync(process.argv[2],'utf8')
const a=src.indexOf('const FR ='), b=src.indexOf('const roomLeft =',a)
assert(a>0 && b>a)
function count(FR,fn,RQ,ra,rb2,ST,crkQueued){
  const seen=new Uint8Array(ST.length)
  let free=0,reclaim=0,stale=0,queued=0,duplicate=0
  for(let k=fn;k>0;){
    const i=FR[--k]
    if(ST[i]!==0) stale++
    else if(seen[i]) duplicate++
    else {seen[i]=1;free++}
  }
  for(let k=ra;k!==rb2;k=(k+1)%RQ.length){
    const i=RQ[k]
    if(ST[i]!==3) stale++
    else if(crkQueued[i]) queued++
    else if(seen[i]) duplicate++
    else {seen[i]=1;reclaim++}
  }
  return {raw:fn+(rb2-ra+RQ.length)%RQ.length,free,reclaim,stale,queued,duplicate,available:free+reclaim}
}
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
let checks=0
function verify(m,FR,fn,RQ,ra,rb,ST,Q){
 const enough=meter(FR.length)
 for(const n of [0,1,1,2,4,88,512,m.available,m.available+1,FR.length+1]){
  assert.equal(enough(n,FR,fn,RQ,ra,rb,ST,Q),n<=m.available)
  checks++
 }
}
const check=Function('MAXP','ST','crkQueued','stack','ring','start','count','assert','verify',src.slice(a,b)+`
  FR.set(stack);fn=stack.length;ra=rb2=start
  for(const i of ring){RQ[rb2]=i;rb2=(rb2+1)%RQ.length}
  const before=[FR.slice(),RQ.slice(),ST.slice(),crkQueued.slice(),fn,ra,rb2]
  const m=count(FR,fn,RQ,ra,rb2,ST,crkQueued)
  verify(m,FR,fn,RQ,ra,rb2,ST,crkQueued)
  assert.deepEqual([FR,RQ,ST,crkQueued,fn,ra,rb2],before)
  let f=0,r=0
  for(let i;(i=slot())!==-1;){
    if(ST[i]===0) f++
    else {assert.equal(ST[i],3);r++}
    ST[i]=1
  }
  assert.deepEqual([m.free,m.reclaim],[f,r])
  assert.equal(m.raw,m.available+m.duplicate+m.queued+m.stale)
  return m
`)
let seed=747
function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
const arr=(n,m)=>Array.from({length:n},()=>rand(m))
const example=check(56000,Uint8Array.from([0,3,3,2,3]),Uint8Array.from([0,0,0,0,1]),[0],[1,1,2,3,4],223998,count,assert,verify)
assert.equal(example.available,3)
let cases=0, wraps=0
for(const n of [17,6000,15000,56000]){
  for(let j=0;j<(n===17?2000:16);j++){
    const start=rand(n*4),len=rand(n*4)
    check(n,Uint8Array.from(arr(n,4)),Uint8Array.from(arr(n,2)),arr(rand(n+1),n),arr(len,n),start,count,assert,verify)
    cases++;if(start+len>=4*n)wraps++
  }
}
const full=check(56000,new Uint8Array(56000),new Uint8Array(56000),Array.from({length:56000},(_,i)=>i),[],0,count,assert,verify)
assert.equal(full.available,56000)
console.log(JSON.stringify({node:process.version,seed:747,cases,wraps,example,full,failed:0},null,2))
const N=56000,F=Int32Array.from({length:N},(_,i)=>i),R=new Int32Array(4*N),S=new Uint8Array(N),Q=S.slice(),probe=meter(N)
function measure(need,f,r){
 const ok=probe(need,F,f,R,0,r,S,Q)
 return {need,raw:f+r,ok,reads:probe.reads}
}
const clean=measure(88,N,0),short=measure(88,87,0)
S.fill(3);R.fill(0)
const stale=measure(2,0,R.length-1)
assert.equal(clean.reads,88);assert(!short.ok&&!stale.ok)
console.log({checks,clean,short,stale})
/* M7/M8 24.42 799a31e. node reports/night/gpt/m8-early/verify.cjs game/bldg.js
仅离线计数。原游戏未增加预检。比较对象是此前全扫描方案，非游戏帧耗。
实际部署应每池复用一个 meter，极致额外 224000 字节。标记溢出清零。
极端重复队列仍可能全扫。未测真实队列分布、时间、画面或 FPS。
{
  "node": "v24.24.0",
  "seed": 747,
  "cases": 2048,
  "wraps": 1007,
  "example": {
    "raw": 6,
    "free": 1,
    "reclaim": 2,
    "stale": 1,
    "queued": 1,
    "duplicate": 1,
    "available": 3
  },
  "full": {
    "raw": 56000,
    "free": 56000,
    "reclaim": 0,
    "stale": 0,
    "queued": 0,
    "duplicate": 0,
    "available": 56000
  },
  "failed": 0
}
{
  checks: 20500,
  clean: { need: 88, raw: 56000, ok: true, reads: 88 },
  short: { need: 88, raw: 87, ok: false, reads: 0 },
  stale: { need: 2, raw: 223999, ok: false, reads: 223999 }
}
*/
