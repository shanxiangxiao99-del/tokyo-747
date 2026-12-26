// Offline only. From repository root: node reports/night/gpt/m7-capacity/slots.cjs game/bldg.js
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
const check=Function('MAXP','ST','crkQueued','stack','ring','start','count','assert',src.slice(a,b)+`
  FR.set(stack);fn=stack.length;ra=rb2=start
  for(const i of ring){RQ[rb2]=i;rb2=(rb2+1)%RQ.length}
  const before=[FR.slice(),RQ.slice(),ST.slice(),crkQueued.slice(),fn,ra,rb2]
  const m=count(FR,fn,RQ,ra,rb2,ST,crkQueued)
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
const example=check(56000,Uint8Array.from([0,3,3,2,3]),Uint8Array.from([0,0,0,0,1]),[0],[1,1,2,3,4],223998,count,assert)
assert.equal(example.available,3)
let cases=0, wraps=0
for(const n of [17,6000,15000,56000]){
  for(let j=0;j<(n===17?2000:16);j++){
    const start=rand(n*4),len=rand(n*4)
    check(n,Uint8Array.from(arr(n,4)),Uint8Array.from(arr(n,2)),arr(rand(n+1),n),arr(len,n),start,count,assert)
    cases++;if(start+len>=4*n)wraps++
  }
}
const full=check(56000,new Uint8Array(56000),new Uint8Array(56000),Array.from({length:56000},(_,i)=>i),[],0,count,assert)
assert.equal(full.available,56000)
console.log(JSON.stringify({node:process.version,seed:747,cases,wraps,example,full,failed:0},null,2))
/* Raw output on 24.42 (799a31e), synthetic allocator snapshots only.
Not a frame-time or live occupancy measurement. Each allocation marks its slot busy.
Equal ring cursors are empty by slot() semantics. No claim about overwritten entries.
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
*/
