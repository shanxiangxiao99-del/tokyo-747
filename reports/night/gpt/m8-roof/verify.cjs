const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
function read(name,sha){
 const s=fs.readFileSync('game/'+name+'.js','utf8')
 assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex'),sha)
 return s
}
const b=read('bldg','43ae5d3b9acce51cd4fb8922a80be77d2f1d5513'),r=read('roof','387f3156d3da4259fc9d62132aaaed402ec6f46e'),s=read('shards','16c2cb6640f4472de62ee094782c9276c32b5032'),g=read('grit','9a1521f2965dcfc7c422ee3720c54598afe3f02b')
function cut(s,a,z){let i=s.indexOf(a),j=s.indexOf(z,i);assert(i>=0&&j>i);return s.slice(i,j)}
const drop=Function('n','live','car','on',`
const GY=4,G={level:2,phys:0},Rf={on},memo=new Map(),r={A:[0,0,20,20]},Bd={hid:[]},City={mark(){}},GR={},DUM={},c0={copy(){}};
let dirty=0,burst=0,calls=0,seed=747;
const Math=Object.create(globalThis.Math);Math.random=()=>{calls++;return (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296};
const rn=()=>Math.random()-.5,Gt={burst(){burst++}},K={L:[],n:8,m:{setColorAt(){},instanceColor:{}}},Sh={k:{r_unit:K},live,nw:0};
`+cut(r,'const key =','const FINE')+cut(s,'Sh.add =','const SK =')+cut(r,'Rf.drop =','Rf.reset =')+cut(b,'const hide =','/* ---------- taking')+`
memo.set(key(r,0),Array.from({length:n},(_,i)=>({x:i,y:12,z:1,k:'unit',s:1,c:{},car:car&&i%2===0})));
hide(r,0);
return {n,live,car,on,issued:Sh.nw,stored:K.L.length,dirty,burst,calls,hidden:r.A[2]===0}
`)
let cases=0
for(const n of [0,1,8,46,47,48,100])for(const live of [0,6400])for(const car of [false,true])for(const on of [false,true]){
 const result=drop(n,live,car,on)
 assert.equal(result.issued,on&&!live?Math.min(47,car?Math.floor(n/2):n):0)
 assert.equal(result.stored,Math.min(result.issued,8));assert(result.hidden);cases++
}
console.log(process.version,{cases,gritBdReferences:g.match(/Bd\.\w+/g)},drop(100,0,false,true),drop(100,6400,false,true))
// Stop at the start of the breakable-cell path. Only simulate a refusal before hide.
const strike=cut(b,'Bd.strike =','    const B = w.B,')+'throw Error("unexpected converted cell")};'
const gate='if (!h.b[7] || h.b[7] === City.px)'
assert(strike.includes(gate))
function build(code){return Function('h','p',`
const Bd={where:()=>null,smash:()=>null},City={hit:()=>h},R={n:{set(x,y,z){this.xyz=[x,y,z]}}};
`+code+'return [Bd.strike(p,{},R),R.n.xyz,R.pen]') }
const old=build(strike),candidate=build(strike.replace(gate,'if (!h.b[7] || h.b[7] === City.px || h.capacityRefused)'))
let tested=0
for(const angle of [0,.5,1,2])for(const u of [-9,-3,0,3,9])for(const v of [-11,-4,0,4,11])for(const y of [6,17,19.9]){
 const h={b:[0,0,20,24,20,angle,4,{},0],c:Math.cos(angle),s:Math.sin(angle),u,v,capacityRefused:true},p={x:0,y,z:0}
 assert.equal(old(h,p)[0],false)
 const ref=old({...h,b:h.b.slice(0,7)},p)
 assert(ref[0]&&ref[2]>0);assert.deepEqual(candidate(h,p),ref);tested++
}
console.log({simulatedRefusals:tested,oldNoContact:tested,matchedSolidReference:tested})
/*
# M8 续验，关联 M7 · 屋顶掉落与容量拒绝
供 Claude 主管评审，Kevin 最终决定。来源 team-hub team/QUEUE.md M8 与 night-gpt 49449eb 整组设计。基线 main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。基线根目录运行 node reports/night/gpt/m8-roof/verify.cjs 或将压缩包解到隔离副本根目录后运行 node verify.cjs 。脚本核验四个源码 blob，原始输出见 results.txt。

1. 56 个组合覆盖开关、车位、0至100个屋顶物件及两档负载。实际 hide、Rf.drop、Sh.add 代码走 Sh.k 对应的独立列表，不直接消耗 Bd.slot。100 个非车位物件最多尝试47次，低负载发出47个，模拟8槽列表循环复用。高负载夹具拒绝全部47个，触发23次 Gt.burst 替身。grit.js 中直接引用 Bd 的仅 Bd.pile。未覆盖间接回调。两次分别消耗470和282次随机抽取（不含真实 grit），规划阶段不可调用真实 hide 或 Rf.drop，否则即使建筑转换取消也会改动地图、装饰、随机序列。
2. 强制模拟容量拒绝，Bd.smash 返回 null 且二次 Bd.where 为空时，现有 Bd.strike 入口300次均返回 false。将拒绝信号提前到 hide 之前并复用不可破坏实体路径，300次法线及穿入量均与原实体分支一致。建议只给确认容量不足的情况使用独立拒绝标识，不能把所有 null 当容量拒绝。Bd.poke 同样在二次查询为空时返回0，需要另核对其调用方。
3. 限制：这是拒绝机制的接口实验，不证明现有游戏实撞发生穿墙。测试按合成局部坐标提供 City.hit，未实现整组规划、拒绝信号或正式补丁。渲染、Gt.burst、City.mark、地图查询均为替身。未覆盖真实碎件池占用、GPU 或长帧。下一步联测 M7 统计、M8 组需求和拒绝信号。
并行 M8-contact 13d99fa 已测拒绝路径，本项补足实际 Sh.add 分流及复用验证。拒绝案例不累计。分支前移两次后改为单文件追加。原始输出如下
v24.24.0 { cases: 56, gritBdReferences: [ 'Bd.pile' ] } {
  n: 100,
  live: 0,
  car: false,
  on: true,
  issued: 47,
  stored: 8,
  dirty: 1,
  burst: 0,
  calls: 470,
  hidden: true
} {
  n: 100,
  live: 6400,
  car: false,
  on: true,
  issued: 0,
  stored: 0,
  dirty: 1,
  burst: 23,
  calls: 282,
  hidden: true
}
{
  simulatedRefusals: 300,
  oldNoContact: 300,
  matchedSolidReference: 300
}
*/
