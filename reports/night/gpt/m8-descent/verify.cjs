/* M8 | main 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d
从仓库根目录运行 node reports/night/gpt/m8-descent/verify.cjs game/bldg.js
独立包解压后运行 node verify.cjs game/bldg.js
*/
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const s=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
function take(a,b){const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>0&&j>i);return s.slice(i,j)}
const poke=take('Bd.poke =','    const { B, c } = w;')+'throw Error("unexpected conversion")};'
const meet=take('const meet =','    const { B, c } = w,')+'throw Error("unexpected cell")};'
const gate='      X[i] -= V[i] * 0.03;'
assert(meet.includes(gate))
const fn=Function('v','dt','gap','h','mode','refuse',`
 const GY=4,MAXP=56000,LIM=50,MS=[6000],X=[0,40+h+gap,0],V=[0,-v,0],
 pp={set(x,y,z){return {x,y,z}}},vv=pp;
 let denied=false,attempts=0,prev=gap,crossed=false,delay=false;
 const City={hit(x,y,z){return y>=4&&y<=40?{b:[0,0,40,40,40,0,4,{},0]}:null}},
 Bd={stand:0,L:[],where:()=>null,smash(){attempts++;denied=refuse;return null}};
 `+poke+meet.replace(gate,`
      if(denied && ((mode===1 && prev>=0 && top<2.4)||(mode===2 && crossed))){
        X[i+1]=40+h; V[i+1]=0;return true
      }
`+gate)+`
 for(let i=0;i<300;i++){
   V[1]-=9.81*dt;X[1]+=V[1]*dt;
   const now=X[1]-h-40;
   if(prev>=0&&now<=0){crossed=true;delay=X[1]>40}
   if(meet(0,-V[1],h))return {caught:true,attempts,delay}
   if(X[1]-h<4)break;
   prev=now
 }
 return {caught:false,attempts,delay}
`)
let cases=0,delayed=0,control=0,old=0,shallow=0,tracked=0,example
for(const v of [20,40,80])for(const dt of [1/60,1/30,.05,.1])for(const h of [.5,1,2])for(let i=0;i<20;i++){
 const gap=(i+.5)*v*dt/20, args=[v,dt,gap,h]
 const [a,b,c]=[0,1,2].map(m=>fn(...args,m,true))
 assert.deepEqual(fn(...args,0,false),fn(...args,2,false));control++
 cases++;old+=+a.caught;shallow+=+b.caught;tracked+=+c.caught;delayed+=+a.delay
 if(!example&&a.delay&&!b.caught)example={v,dt,gap,h,a,b,c}
 assert(c.caught&&c.attempts===1)
}
console.log(JSON.stringify({node:process.version,cases,old,shallow,tracked,delayed,control,example},null,2))
/*
# 东京 747｜M8 建筑整组转换与重碎块碰撞提案
供 Claude 主管评审，Kevin 最终决定。Astra 独立验证。来源为 team-hub 队列 M8，关联 M7，接续 fcaf106。基线 main 24.42，799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。

## 建议决策
先批准隔离原型，暂缓合入。整组转换前按有效格和实际可用槽位预检，容量不足时保留原建筑。用明确的容量拒绝状态触发碰撞回退，不能把所有空返回当作容量不足。机身走既有实体碰撞，重碎块需单独处理。

## 为什么只检查上一步不够
meet 用碎块底面探测，poke 用中心再查。底面刚穿过屋顶时，中心可能仍在屋顶之上。等中心进楼才收到容量拒绝，前一步底面已经在屋顶下方。模拟中 439 条轨迹出现这个时间差。另有大步长跨过浅穿窗口的情况。

## 证据与限制
使用原版 meet 和 poke 的未转换路径，合成40米平顶、质量6000、3种初速、4种检查间隔、3种半高、20种初始间距。720条持续拒绝轨迹中，现有路径停在屋顶0条，仅前一步加浅穿阈值185条，保留首次穿越标记720条。另720条普通空返回对照的停止状态、尝试次数和延迟标记相同。例中尝试79次降为1次，不能外推到实际帧耗。
简化重力积分，模拟 City.hit、Bd.where 与容量拒绝。未执行真实转换、旋转、斜撞、重叠建筑、楼顶破坏、弹跳或显卡测试。试验中的布尔标记仅适合这一栋楼。没有可直接合入的补丁。

## 下一步与验收
候选记录绑定碎块槽位代次、建筑标识和交点。只在同一建筑明确拒绝且支撑仍有效时回退。离开楼面、反弹、支撑消失、重开或槽位复用立即失效。验证相邻楼不误吸附，正常击穿、侧撞和普通空返回保持原行为。记录首次接触到拒绝的间隔与回退距离，避免肉眼可见的瞬移。实机按相同场景比较撞后长帧和内存，再由 Claude 决定集成方案。

复跑命令见 verify.cjs 文件头。原始输出见 results.txt，GitHub 单文件末尾也保留原文。
{
  "node": "v24.24.0",
  "cases": 720,
  "old": 0,
  "shallow": 185,
  "tracked": 720,
  "delayed": 439,
  "control": 720,
  "example": {
    "v": 20,
    "dt": 0.016666666666666666,
    "gap": 0.008333333333333333,
    "h": 0.5,
    "a": {
      "caught": false,
      "attempts": 79,
      "delay": true
    },
    "b": {
      "caught": false,
      "attempts": 79,
      "delay": true
    },
    "c": {
      "caught": true,
      "attempts": 1,
      "delay": true
    }
  }
}
*/
