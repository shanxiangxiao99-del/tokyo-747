// M8 | node verify.cjs game/bldg.js
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
function section(a,b){let i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)}
const {Bd,enter,reset}=Function('const Bd={},GY=4;'+section('  const PC2 =','  Bd.pile =')+
 section('  const layer =','\n  };')+'\n  };\n'+section('  const at =','  /* height of one structure')+
 'return {Bd,enter,reset(){HG.fill(undefined);gOn=false}}')()
const counts={}
for(let i=0;i<36;i++)for(const sign of [-1,1]){
 const a=i*Math.PI/18,c=Math.cos(a),s=Math.sin(a),r={}
 const make=()=>({x:100,z:-40,y0:4,h:12,ys:[0,5,12],nx:3,ny:2,nz:1,w:24,d:10,c,s,r,k:7,left:6,cs:new Uint8Array(6).fill(1),F:{mv:new Uint8Array(6)}})
 const point=u=>[100+c*u,-40+s*u],p=point(sign*8),q=point(-sign*8)
 const lookup=([x,z])=>Bd.where(x,15.99,z)
 const left=sign===1?5:3,right=8-left
 for(const state of ['intact','lowerLost','startOpen','endOpen','startLost','endLost','moving','restart','holeBetween','overlapPriority']){
  reset();const B=make();enter(B)
  assert.equal(lookup(p).c,left);assert.equal(lookup(q).c,right)
  if(state==='lowerLost')B.cs[left-3]=0
  if(state==='startOpen')B.cs[left]=2
  if(state==='endOpen')B.cs[right]=2
  if(state==='startLost')B.cs[left]=0
  if(state==='endLost')B.cs[right]=0
  if(state==='moving')B.F.mv[left]=1
  if(state==='restart'){reset();enter(make())}
  if(state==='holeBetween')B.cs[4]=0
  if(state==='overlapPriority'){reset();const other=make();other.k=8;other.cs[right]=0;enter(other);enter(B)}
  function solid(w){return !!w&&w.B===B&&w.B.cs[w.c]===1}
  const u=lookup(p),v=lookup(q)
  const borrowed=solid(u)&&solid(v)
  const ends=solid(lookup(p))&&solid(lookup(q))
  const top=[p,q].every(t=>Bd.top(...t)===16)
  // One inner column on this axis-aligned local transect only.
  const span=ends&&solid(lookup(point(0)))
  const expected=['intact','lowerLost'].includes(state)
  assert.equal(span,expected)
  const row=counts[state]??=[0,0,0,0,0]
  ;[top,borrowed,ends,span,expected].forEach((t,j)=>row[j]+=Number(t))
 }
}
console.log('72 cases/row | accepted by height, borrowed results, immediate checks, 3 columns, expected')
for(const [k,v] of Object.entries(counts))console.log(k,...v)
assert.equal(counts.startOpen[1],72)
assert.equal(counts.overlapPriority[1],72)
assert.equal(counts.holeBetween[2],72)
console.log('720/720 three-column policy matches')
/*
# M8 整组转换 · 屋顶旧接触复核
2026-12-26 洛杉矶。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。team/QUEUE.md M8，续 m8-angled。供 Claude 评审，Kevin 决定。
基线根目录用 Node v24.24.0 执行 node verify.cjs game/bldg.js（脚本路径按解压位置调整）。脚本锁定源文件 Git blob，提取原 grid0、enter、layer、at、Bd.where、Bd.top。合成双层三列楼，36 个转角，两个方向，十种状态。
仅评估已转换楼的旧接触可否继续沿用。候选要求同一楼对象、原高度沿途各列均为完整非移动格。拒绝旧记录后仍走当前碰撞逻辑，开放格可能有真实楼板，不能推定为空。静态楼转动态楼、重开、碎块换代均应清旧记录。
撤回只比两端顶高的方案，五类共 360 次不符合此规则。Bd.where 共用 hc，先借出两份结果再判断，起点开放或起点命中另一楼时共 144 次错误放行，另有 72 次中间断顶。改成每次查询立即判断，两端仍漏中间断顶。三列都查后 720 例与预设规则相符。重开用原网格清空语句与同号同高新对象模拟，重叠项另模拟候选顺序变化。
建议先在明确拒绝转换且确需复用旧接触的路径复查。勿长期持有楼对象，避免拖住整栋楼的数组。三列中点只适用于本夹具，任意斜线需逐格遍历或跨格时放弃旧记录。下一步验证斜穿角点与边界。无生产补丁，未证明主线存在同样误用。未跑完整重开、游戏撞击、图形或耗时测试。
72 cases/row | accepted by height, borrowed results, immediate checks, 3 columns, expected
intact 72 72 72 72 72
lowerLost 72 72 72 72 72
startOpen 72 72 0 0 0
endOpen 72 0 0 0 0
startLost 0 0 0 0 0
endLost 0 0 0 0 0
moving 0 0 0 0 0
restart 72 0 0 0 0
holeBetween 72 72 72 0 0
overlapPriority 72 72 0 0 0
720/720 three-column policy matches
*/
