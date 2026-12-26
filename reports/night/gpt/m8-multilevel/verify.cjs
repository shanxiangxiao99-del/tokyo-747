// M8 | node verify.cjs game/bldg.js
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
function section(a,b){let i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)}
const {Bd,enter,reset}=Function('const Bd={},GY=4;'+section('  const PC2 =','  Bd.pile =')+
 section('  const layer =','\n  };')+'\n  };\n'+section('  const at =','  /* height of one structure')+
 'return {Bd,enter,reset(){HG.fill(undefined);gOn=false}}')()
// M8 24.42. 3-D segment against a rotated, partially broken foreground grid.
// Precondition: rear building already checked for continuous support.
let seed=747
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function make(x,z,w,d,a){
 return {x,z,w,d,c:Math.cos(a),s:Math.sin(a),y0:4,h:16,ys:[0,3,8,12,16],nx:4,ny:4,nz:3,
 left:48,k:7,cs:new Uint8Array(48).fill(1),F:{mv:new Uint8Array(48)}}
}
function local(B,[x,y,z]){
 const u=x-B.x,v=z-B.z
 return [(u*B.c+v*B.s)*4/B.w+2,y-4,(v*B.c-u*B.s)*3/B.d+1.5]
}
const planes=[[0,1,2,3,4],[0,3,8,12,16],[0,1,2,3]]
// Independent oracle: partition at all planes then ask real Bd.where.
function reference(B,A,Z){
 const P=local(B,A),Q=local(B,Z),ts=[0,1]
 for(let j=0;j<3;j++)for(const p of planes[j]){
  const t=(p-P[j])/(Q[j]-P[j]);if(t>0&&t<1)ts.push(t)
 }
 ts.sort((x,y)=>x-y)
 function hit(t){return Bd.where(...A.map((v,i)=>v+t*(Z[i]-v)))?.B===B}
 return {any:ts.some((t,i)=>i&&hit((t+ts[i-1])/2)),three:[0,.5,1].some(hit)}
}
function clipped(p,q,i,j,k){
 let lo=0,hi=1
 for(let d=0;d<3;d++){
  const a=d===0?i:d===1?j:k,axis=planes[d],v=q[d]-p[d]
  const x=axis[a]-1e-9-p[d],y=axis[a+1]+1e-9-p[d]
  if(!v){if(x>0||y<0)return false;continue}
  lo=Math.max(lo,Math.min(x/v,y/v));hi=Math.min(hi,Math.max(x/v,y/v))
  if(lo>hi)return false
 }
 return true
}
function candidate(B,A,Z,limit,trim){
 const p=local(B,A),q=local(B,Z)
 let checked=0
 const lo=[0,0,0],hi=[4,4,3]
 if(trim)for(let d=0;d<3;d++){
  const axis=planes[d],a=Math.min(p[d],q[d])-1e-9,b=Math.max(p[d],q[d])+1e-9
  while(lo[d]<hi[d]&&axis[lo[d]+1]<a)lo[d]++
  while(hi[d]>lo[d]&&axis[hi[d]-1]>b)hi[d]--
  if(lo[d]===hi[d])return [false,0,false]
 }
 for(let j=lo[1];j<hi[1];j++)for(let k=lo[2];k<hi[2];k++)for(let i=lo[0];i<hi[0];i++){
  if(checked===limit)return [true,checked,true]
  checked++
  const n=j*12+k*4+i
  if(B.cs[n]&&!B.F.mv[n]&&clipped(p,q,i,j,k))return [true,checked,false]
 }
 return [false,checked,false]
}
// Visit only cells intersected in time order. Ambiguity means normal query.
function walk(B,A,Z,limit){
 const p=local(B,A),q=local(B,Z),v=q.map((x,i)=>x-p[i])
 let left=0,right=1,checked=0
 for(let d=0;d<3;d++){
  if(!v[d])return [true,0,true]
  const a=-p[d]/v[d],b=(planes[d].at(-1)-p[d])/v[d]
  left=Math.max(left,Math.min(a,b));right=Math.min(right,Math.max(a,b))
 }
 if(right<left-1e-10)return [false,0,false]
 const pos=[0,0,0]
 for(let d=0;d<3;d++){
  const x=p[d]+left*v[d],axis=planes[d]
  for(let k=1;k<axis.length-1;k++){
   if(Math.abs(x-axis[k])<1e-9)return [true,0,true]
   if(x>axis[k])pos[d]=k
  }
 }
 while(checked<limit){
  if(right-left<1e-10)return [true,checked,true]
  const n=pos[1]*12+pos[2]*4+pos[0]
  checked++
  if(B.cs[n]&&!B.F.mv[n])return [true,checked,false]
  let t=Infinity,next=-1,second=Infinity
  for(let d=0;d<3;d++){
   const k=pos[d]+Number(v[d]>0)
   if(k===0||k===planes[d].length-1)continue
   const cut=(planes[d][k]-p[d])/v[d]
   if(cut<t){second=t;t=cut;next=d}else second=Math.min(second,cut)
  }
  if(t>right+1e-10)return [false,checked,false]
  if(t<=left||second-t<1e-10||t>=right-1e-10)return [true,checked,true]
  pos[next]+=Math.sign(v[next]);left=t
 }
 return [true,checked,true]
}

const stats={paths:0,changed:0,threeMiss:0,stale:0,restarted:0}
const totals=[false,true,'walk'].flatMap(trim=>[8,16,32,48].map(limit=>({trim,limit,extra:0,miss:0,checked:0,budget:0})))
for(let run=0;run<4000;run++){
 const x=run%2?8309:0,z=run%2?-5157:0
 let rear=make(x,z,80,80,0)
 const front=make(x+rand()*18-9,z+rand()*12-6,8+rand()*20,6+rand()*16,rand()*Math.PI)
 reset();enter(front);enter(rear)
 const A=[x-24,4.1+rand()*15.8,z+rand()*28-14],Z=[x+24,4.1+rand()*15.8,z+rand()*28-14]
 let previous=false
 for(let frame=0;frame<8;frame++){
  for(let n=0;n<48;n++){
   front.cs[n]=frame===0?0:Math.floor(rand()*3)
   front.F.mv[n]=Number(rand()<.4)
  }
  if(frame===4){
   const old=rear;rear=make(x,z,80,80,0)
   reset();enter(front);enter(rear)
   assert.notEqual(old,rear);assert.equal(old.k,rear.k)
   assert.equal(Bd.where(...A).B,rear);stats.restarted++
  }
  const {any,three}=reference(front,A,Z)
  stats.paths++;if(any)stats.changed++
  if(any&&!three)stats.threeMiss++
  if(any&&!previous&&frame!==4)stats.stale++
  previous=any
  for(const r of totals){
   const [deny,checked,budget]=(r.trim==='walk'?walk:candidate)(front,A,Z,r.limit,r.trim)
   r.checked+=checked;r.budget+=Number(budget)
   if(!deny&&any)r.miss++
   if(deny&&!any)r.extra++
  }
 }
}
console.log(JSON.stringify({stats,totals},null,2))
for(const r of totals)assert.equal(r.miss,0)
// Cross eight interior planes without ties. Nine empty cells.
const front=make(0,0,8,6,0),rear=make(0,0,80,80,0)
reset();enter(front);enter(rear)
const stress={paths:0,limit8:0,limit16:0}
for(let i=0;i<256;i++){
 const A=[-3.9,4.1+rand(),-2.9],Z=[3.9,19.9-rand(),2.9]
 front.cs.fill(0)
 for(const [a,b] of [[A,Z],[Z,A]]){
  assert.equal(reference(front,a,b).any,false)
  stress.paths++
  for(const limit of [8,16]){
   const [deny,reads]=walk(front,a,b,limit)
   if(deny)stress['limit'+limit]++
   assert.equal(reads,limit===8?8:9)
   assert.equal(deny,limit===8)
  }
 }
}
console.log(stress)
/*
M8 | 24.42 799a31e Node 24.24.0
node reports/night/gpt/m8-multilevel/verify.cjs game/bldg.js
4000条路径，每条8次快照，前楼4×3×4，楼层不等高，后楼完整。每轮改变格状态与移动标记。
第5次清网格并同号重建后楼，未模拟游戏完整重开。按所有切面分段，原 Bd.where 逐段判断首命中。
changed 为前楼挡路，stale 为从未挡变成挡路且非重建帧，threeMiss 为三点漏判。
trim false 固定扫描，true 缩小范围，walk 按路径穿格。extra 为多余重查，miss 为错误放行。
budget 为耗尽或保守退出。checked 仅计格访问，不含计算、分配和空间查询成本。
追加512条反向及正向空楼长斜线，8格上限全部回退，16格无回退。仅单前楼，未覆盖任意多楼、
近浮点边界、真实整局、GPU、帧耗或动态连续积分。不能把格数降幅当成性能收益。未修改游戏。
{
  "stats": {
    "paths": 32000,
    "changed": 19500,
    "threeMiss": 13018,
    "stale": 4712,
    "restarted": 4000
  },
  "totals": [
    {
      "trim": false,
      "limit": 8,
      "extra": 12500,
      "miss": 0,
      "checked": 250714,
      "budget": 30652
    },
    {
      "trim": false,
      "limit": 16,
      "extra": 12500,
      "miss": 0,
      "checked": 486446,
      "budget": 26086
    },
    {
      "trim": false,
      "limit": 32,
      "extra": 12500,
      "miss": 0,
      "checked": 823984,
      "budget": 16060
    },
    {
      "trim": false,
      "limit": 48,
      "extra": 0,
      "miss": 0,
      "checked": 1047364,
      "budget": 0
    },
    {
      "trim": true,
      "limit": 8,
      "extra": 8936,
      "miss": 0,
      "checked": 199074,
      "budget": 18449
    },
    {
      "trim": true,
      "limit": 16,
      "extra": 5339,
      "miss": 0,
      "checked": 311454,
      "budget": 8609
    },
    {
      "trim": true,
      "limit": 32,
      "extra": 1765,
      "miss": 0,
      "checked": 381526,
      "budget": 1846
    },
    {
      "trim": true,
      "limit": 48,
      "extra": 0,
      "miss": 0,
      "checked": 393661,
      "budget": 0
    },
    {
      "trim": "walk",
      "limit": 8,
      "extra": 0,
      "miss": 0,
      "checked": 62269,
      "budget": 0
    },
    {
      "trim": "walk",
      "limit": 16,
      "extra": 0,
      "miss": 0,
      "checked": 62269,
      "budget": 0
    },
    {
      "trim": "walk",
      "limit": 32,
      "extra": 0,
      "miss": 0,
      "checked": 62269,
      "budget": 0
    },
    {
      "trim": "walk",
      "limit": 48,
      "extra": 0,
      "miss": 0,
      "checked": 62269,
      "budget": 0
    }
  ]
}
{ paths: 512, limit8: 512, limit16: 0 }
*/
