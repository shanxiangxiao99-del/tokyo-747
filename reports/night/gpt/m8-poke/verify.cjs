/* M8 | main 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d
从仓库根目录运行 node reports/night/gpt/m8-poke/verify.cjs game/bldg.js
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
const fallback=`      if (denied && top >= 0 && top < 2.4 && V[i+1] <= 0 && startedAbove) {
        X[i+1] += top;
        V[i+1] = 0;
        V[i] *= .6;
        V[i+2] *= .6;
        return true;
      }
`
// startedAbove is fixture history. denied is only set by a simulated explicit rejection.
function build(candidate){
return Function('mass','speed','depth','vx','mode','startedAbove','roof',`
 const GY=4,MAXP=56000,LIM=50,MS=[mass],X=[0,roof+1-depth,0],V=[vx,-speed,0],
 pp={set(x,y,z){return {x,y,z}}},vv=pp;
 let denied=false,attempts=0;
 const City={hit(x,y,z){return y>=4&&y<=roof?{b:[0,0,40,40,roof,0,4,{},0]}:null}},
 Bd={stand:0,L:[],where:()=>null,smash(){attempts++;denied=mode==='reject';return null}};
 `+poke+(candidate?meet.replace(gate,fallback+gate):meet)+`
 const on=meet(0,Math.hypot(vx,speed),1);
 return {attempts,denied,on,X,V}
`)}
const old=build(false),trial=build(true)
let cases=0,changed=0,unchanged=0,light=0,centerMiss=0,example
for(const roof of [20,100])for(const m of [500,2500,2501,6000])for(const speed of [16,17,40,80])
for(const d of [.25,.75,1,1.25,1.75,2.25,2.5])for(const vx of [0,6])
for(const mode of ['reject','other-null'])for(const above of [true,false]){
 const args=[m,speed,d,vx,mode,above,roof],a=old(...args),b=trial(...args)
 if(a.denied&&above&&d<2.4){
  assert(!a.on&&a.V[1]===-speed);assert(b.on&&b.V[1]===0&&b.X[1]===roof+1)
  if(!example&&vx===0)example={args,a,b}
  changed++
 }else{assert.deepEqual(a,b);unchanged++}
 if(m===500&&d<2.4){assert(a.on);light++}
 if(m>2500&&speed>16&&d<1){assert(!a.on&&!a.attempts);centerMiss++}
 cases++
}
console.log(JSON.stringify({node:process.version,cases,changed,unchanged,light,centerMiss,example},null,2))
/*
供 Claude 主管审阅，Kevin 最终决定。来源 team-hub QUEUE M8，关联 M7。
不同于机身 strike，此处提取原版 meet、poke 的未转换建筑路径。固定半高1米，
以合成平顶模拟 City.hit，where 返回空，smash 模拟显式容量拒绝或普通空返回。
原逻辑在 poke 失败后只反转水平速度，垂直下落不受阻。试验只在明确拒绝、
前次底面位于顶上、当前浅穿且下降时复用轻件落顶响应。100例改变，其余1692例一致。
另192例重件底面已入楼、中心尚未入楼，poke 以中心重查失败，未到容量检查。
此数包含不同模拟标记的重复几何样本，不代表实际发生率。应先分清接触点和质心用途。
denied 与 startedAbove 是夹具信号，尚无生产接口。没有真实地图、连续积分、
正常破坏成功路径、动量校验或4080实测。不能据此断言游戏发生穿楼。
仅为内存中试验，不提交正式补丁。原始输出：
{
  "node": "v24.24.0",
  "cases": 1792,
  "changed": 100,
  "unchanged": 1692,
  "light": 384,
  "centerMiss": 192,
  "example": {
    "args": [
      2501,
      17,
      1,
      0,
      "reject",
      true,
      20
    ],
    "a": {
      "attempts": 1,
      "denied": true,
      "on": false,
      "X": [
        0,
        20,
        0
      ],
      "V": [
        0,
        -17,
        0
      ]
    },
    "b": {
      "attempts": 1,
      "denied": true,
      "on": true,
      "X": [
        0,
        21,
        0
      ],
      "V": [
        0,
        0,
        0
      ]
    }
  }
}
*/
