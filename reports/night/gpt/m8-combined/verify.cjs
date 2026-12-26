const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const s=fs.readFileSync(process.argv[2]||'game/bldg.js','utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
function part(a,b){let i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j)}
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
const run=Function('count','need','r','cap','fine','y',`
const Bd={fine,L:[],hid:[],lamps(){}},GY=4,City={forget(){},mark(){}},Rf={drop(){}},near9=()=>[r],supN=()=>1,enter=()=>{},clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),t0={set(x,y,z){Object.assign(this,{x,y,z})}};
let issued=0,miss=0,draws=0;
const Math=Object.create(globalThis.Math);Math.random=()=>{draws++;return .34};
const MAXP=56000,ST=new Uint8Array(MAXP),crkQueued=new Uint8Array(MAXP);
`+part('const FR =','const roomLeft =')+`
if(Number.isFinite(cap)){
 ST.fill(1); fn=0; ra=rb2=RQ.length-3;
 for(let i=0;i<cap;i++){
   if(i%2===0){ST[i]=0;FR[fn++]=i}
   else{ST[i]=3;RQ[rb2]=i;rb2=(rb2+1)%RQ.length}
 }
}
if(Number.isFinite(cap)){
 // Add stale, queued and duplicate records, including an invalid FR entry.
 FR[fn++]=MAXP-1
 ST[MAXP-2]=3;crkQueued[MAXP-2]=1
 for(const id of [1,MAXP-1,MAXP-2]){
  RQ[rb2]=id;rb2=(rb2+1)%RQ.length
 }
}
const stats=count(FR,fn,RQ,ra,rb2,ST,crkQueued)
if(need>stats.available)return {stats,issued,draws,hidden:Bd.hid.length}
const ids=[]
const piece=()=>{const id=slot();if(id<0)miss++;else{ST[id]=1;issued++;ids.push(id)}return id};
`+part('const FH =','/* flat grids')+part('const mid =','const mCell =')+part('const hide =','/* ---------- taking')+part('Bd.smash =','const near9 =')+`
Bd.smash([0,0,0,0,0,0,0,r,0],{y});
return {stats,ids,issued,miss,draws,hidden:Bd.hid.map(h=>h[1]),rows:Bd.L.map(b=>[b.k,b.left,b.on?.k??-1]),raw:Bd.L.reduce((a,b)=>a+b.id.length,0)}
`)
function group(n,w,shift){
 const r={n,A:[],B:[],Y:[]}
 for(let i=0;i<n;i++){
 r.A.push(i===1?shift:0,0,w,w)
 r.B.push(12,i===1?.25:0,.5,1)
 r.Y.push(4+12*Math.max(0,i-1))
 }return r
}
let cases=0,blocked=0,rawWrong=0,accepted=0
for(const fine of [false,true])for(const n of [3,5,10,13])for(const w of [12,25,44])for(const shift of [0,w*.4])for(const y of [6,40,101]){
 const src=group(n,w,shift),before=structuredClone(src)
 const full=run(count,0,structuredClone(src),Infinity,fine,y)
 const need=full.issued
 assert(need>4&&need<55998)
 for(const cap of [0,1,need-3,need-1,need,need+1]){
  const old=run(count,0,structuredClone(src),cap,fine,y)
  const input=structuredClone(src),out=run(count,need,input,cap,fine,y)
  assert.deepEqual(out.stats,old.stats)
  assert.equal(out.stats.available,cap)
  assert.equal(old.miss,Math.max(0,need-cap))
  assert.equal(new Set(old.ids).size,old.issued)
  if(old.miss){
    assert.deepEqual(input,before)
    assert.equal(out.issued+out.draws+out.hidden,0)
    if(out.stats.raw>=need)rawWrong++
    blocked++
  }else{
    assert.deepEqual(out,old)
    accepted++
  }
  cases++
 }
}
console.log(JSON.stringify({node:process.version,cases,blocked,accepted,rawWrong}))
/*
M7 + M8 / main 799a31e. Run from root: node reports/night/gpt/m8-combined/verify.cjs
{"node":"v24.24.0","cases":864,"blocked":576,"accepted":288,"rawWrong":288}
合成队列刻意加入失效、重复和等碎裂记录。rawWrong 为只看记录总数会错误放行的次数。
需求用充足容量独立副本测算。拒绝路径未执行 smash，未测调用方实际碰撞。
成功路径对照同一池原调用的槽号、支撑摘要、隐藏、随机调用次数等返回字段。
固定随机值，替代屋顶、邻域和渲染写入。未测真实频率、完整画面或帧耗，不直接上生产。
*/
