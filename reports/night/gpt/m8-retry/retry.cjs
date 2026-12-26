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
const fixture=(`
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
const run=Function('count','need','r','cap','fine','y',fixture)
function group(n,w,shift){
 const r={n,A:[],B:[],Y:[]}
 for(let i=0;i<n;i++){
 r.A.push(i===1?shift:0,0,w,w)
 r.B.push(12,i===1?.25:0,.5,1)
 r.Y.push(4+12*Math.max(0,i-1))
 }return r
}
// Offline integration up to the post-smash lookup. No impulse solver.
const strike=part('Bd.strike =','    const B = w.B,')
const test=Function('count','r','need','repeat','assert','w','axis',fixture.split('const stats=count')[0].replace('const Bd=', 'const fine=0,cap=need-1;const Bd=')+
'const ids=[];const piece=()=>'+fixture.split('const piece=()=>')[1].split('Bd.smash([0,0,0,0,0,0,0,r,0],{y});')[0]+
`
const h={b:[0,0,w,w,16,0,0,r,0],c:1,s:0,u:axis===0?w/2-1:0,v:axis===1?w/2-1:0}
City.hit=()=>h
Bd.where=()=>Bd.L.length?{B:Bd.L[0]}:null
const p={x:h.u,y:axis===2?15:7,z:h.v}
`+strike.replace('if (!h.b[7]', 'if (count(FR,fn,RQ,ra,rb2,ST,crkQueued).available<need || !h.b[7]')+`
return 'converted'}
const snap=()=>[fn,ra,rb2,issued,miss,draws,Bd.fine,Bd.hp,Bd.L.length,Bd.hid.length,r.A.slice()]
const before=snap()
for(let i=0;i<repeat;i++){
 const R={n:{set(...v){R.normal=v}}}
 assert.equal(Bd.strike(p,{},R),true)
 assert.equal(R.pen,1)
 assert.equal(R.normal[axis===0?0:axis===1?2:1],1)
 assert.deepEqual(snap(),before)
}
ST[need-1]=0;FR[fn++]=need-1
assert.equal(Bd.strike(p,{},{}),'converted')
assert.equal(issued,need);assert.equal(miss,0);assert.equal(new Set(ids).size,need)
assert.equal(Bd.fine,0)
return {ids,draws,rows:Bd.L.map(x=>[x.k,x.left,x.on?.k??-1]),hidden:Bd.hid.map(h=>h[1])}
`)
let cases=0
for(const n of [3,5,10,13])for(const w of [12,25,44])for(const shift of [0,w*.4])for(const axis of [0,1,2]){
 const g=group(n,w,shift)
 const need=run(count,0,structuredClone(g),Infinity,1,axis===2?15:7).issued
 const go=k=>test(count,structuredClone(g),need,k,assert,w,axis)
 assert.deepEqual(go(8),go(0));cases++
}
console.log({cases,denied:cases*8,recovered:cases})
/*
M8 | main 799a31e | Node 24.24.0
node reports/night/gpt/m8-retry/retry.cjs game/bldg.js
{ cases: 72, denied: 576, recovered: 72 }
在内存中修改 strike 入口，缺 1 槽连续拒绝 8 次后补 1 槽，与立即补足的对照比较。
检查穿入深度、轴向法线、计数、隐藏、随机调用数、槽号与支撑摘要。
使用完整容量副本提前得到需求。City.hit、where、屋顶、piece 和邻域为替身，
成功只验证至重新查询，未运行冲量、真实渲染或 4080。全池扫描不应用于每次正式接触。
*/
