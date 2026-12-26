// M8 / 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d
// node reports/night/gpt/m8-angled/verify.cjs game/city.js
const assert=require('node:assert/strict'),fs=require('fs'),crypto=require('crypto')
const s=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex'),'da96b5f899fbc69eb3ccefbbe0cc82bf33b99872')
let list=[]
const City={near:()=>list}
Function('City',s.slice(s.indexOf('  City.hit ='),s.indexOf('  City.top =',s.indexOf('  City.hit ='))))(City)
const stats={}
for(const a of [0,.4,1.1,2.8])for(const w of [4,8,16])for(const z of [-3,0,3])for(const gap of [.1,.5,1])for(const side of [-1,1]){
 const c=Math.cos(a),t=Math.sin(a),r={}
 const box=(d,id=r,k=0,y=40)=>[d*c,d*t,w,10,y,a,4,id,k,c,t,Math.hypot(w,10)/2,false]
 const point=(u,y)=>[u*c-z*t,y,u*t+z*c]
 const d=side*(w+gap),u=side*(w/2-.2)
 const p=point(u-side*.1,40.5),q=point(u+side*.1,39.5)
 const f=(p[1]-40)/(p[1]-q[1]),hit=p.map((v,i)=>v+(q[i]-v)*f)
 list=[box(0),box(d,r,1)]
 const b=City.hit(...hit).b
 const ticket={r:b[7],k:b[8],top:b[4],generation:1}
 for(const mode of ['same','nearby','replaced','lowered','gone','reuse','bounce','outside','notDenied']){
  list=[box(0),box(d,r,1)]
  if(mode==='replaced')list[0]=box(0,{})
  if(mode==='gone')list.shift()
  if(mode==='lowered')list[0]=box(0,r,0,39.6)
  const current=point(mode==='nearby'?d-side*(w/2-.2):mode==='outside'?side*(w/2+gap/2):u+side*.14,39.3)
  const now=City.hit(...current)?.b,support=City.hit(...hit)?.b
  const denied=mode!=='notDenied'&&!!now
  const same=x=>x&&x[7]===ticket.r&&x[8]===ticket.k&&x[4]===ticket.top
  const accept=!!(denied&&same(now)&&same(support)&&ticket.generation===(mode==='reuse'?2:1)&&mode!=='bounce')
  const row=stats[mode]??={cases:0,flagOnly:0,guarded:0}
  row.cases++;row.flagOnly+=+denied;row.guarded+=+accept
  assert.equal(accept,mode==='same')
 }
}
console.log(JSON.stringify({node:process.version,stats},null,2))
/*
# M8 斜向落顶的接触记录失效规则
基线 24.42 · 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。来源 team/QUEUE.md M8，承接 f70f3d1。供 Claude 主管评审，Kevin 决定。
上一版布尔记录在单栋平顶测试中可用，但在两个相邻屋顶之间会沿用旧接触。建议只在明确容量拒绝时复查，核对原交点和当前位置命中的建筑数据集、楼号及顶高。槽位代次变化、反弹、离开或支撑消失立即清除旧记录。清除后允许独立的新碰撞。
提取原版 City.hit，合成旋转双楼，4个角度、3种宽度、3条横向位置、3档楼距、两个方向。9类情形各216例，合计1944例。上一版简化条件在邻楼、同号换楼、降顶、槽位复用和反弹五类共1080例误用旧记录。新规则全部拒绝，保留216例同楼有效接触。消失、楼间空隙和无拒绝两版都未回退。
候选逻辑仅在测试内。首次穿越用线段求交，后续位置、反弹、代次和拒绝由夹具指定。未覆盖瞬间离开后又返回、同号同高重建、真实毁损格、物理积分、实机帧耗。下一步需核验 Bd.where 的局部支撑和建筑重置代次。勿将样本比例作为游戏误判率。
解压后在基线根目录运行 node verify.cjs game/city.js。GitHub 路径见脚本头部。
{
  "node": "v24.24.0",
  "stats": {
    "same": {
      "cases": 216,
      "flagOnly": 216,
      "guarded": 216
    },
    "nearby": {
      "cases": 216,
      "flagOnly": 216,
      "guarded": 0
    },
    "replaced": {
      "cases": 216,
      "flagOnly": 216,
      "guarded": 0
    },
    "lowered": {
      "cases": 216,
      "flagOnly": 216,
      "guarded": 0
    },
    "gone": {
      "cases": 216,
      "flagOnly": 0,
      "guarded": 0
    },
    "reuse": {
      "cases": 216,
      "flagOnly": 216,
      "guarded": 0
    },
    "bounce": {
      "cases": 216,
      "flagOnly": 216,
      "guarded": 0
    },
    "outside": {
      "cases": 216,
      "flagOnly": 0,
      "guarded": 0
    },
    "notDenied": {
      "cases": 216,
      "flagOnly": 0,
      "guarded": 0
    }
  }
}
*/
