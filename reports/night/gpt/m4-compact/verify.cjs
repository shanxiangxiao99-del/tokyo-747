// M4 + M7 | node verify.cjs game/bldg.js
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)
let seed=747
function rand(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
function run(n,holes){
 const alloc=m=>Array.from({length:7},(_,k)=>new Float32Array(m*(k===6?1:4)))
 const S=alloc(n),B=S[1],D=S[3],map=new Int32Array(n),idx=new Int32Array(n*2)
 // Split output buffers; worst case both passes include every .5 style.
 const O=[alloc(n),alloc(n)],length=[0,0]
 for(const a of S)for(let j=0;j<a.length;j++)a[j]=rand()
 for(let i=0;i<n;i++){
  B[4*i+3]=rand()<.25?0:1
  D[4*i]=i>0&&i<n-1&&rand()<holes?0:1
 }
 function copy(k,i,t,j){
  const a=S[k],b=O[t][k],x=i*4,y=j*4
  b[y]=a[x];b[y+1]=a[x+1];b[y+2]=a[x+2];b[y+3]=a[x+3]
 }
 function put(i,t){
  const j=length[t]++
  idx[t*n+j]=i;map[i]=t*n+j
  for(let k=0;k<6;k++)copy(k,i,t,j)
  O[t][6][j]=S[6][i]
 }
 function rebuild(){
  length[0]=length[1]=0
  for(let i=0;i<n;i++){
   map[i]=-1
   if(D[4*i]<=0)continue
   const v=B[4*i+3]
   if(!(v<.5))put(i,0)
   if(!(v>.5)){put(i,1);if(!(v<.5))map[i]=-2}
  }
 }
 function gather(){
  for(let t=0;t<2;t++)for(let j=0;j<length[t];j++){
   const i=idx[t*n+j];copy(4,i,t,j);copy(5,i,t,j);O[t][6][j]=S[6][i]
  }
 }
 const dirty=new Int32Array(Math.ceil(n*.05))
 function scatter(){
  for(let j=0;j<dirty.length;j++){
   const i=dirty[j],m=map[i]
   if(m===-2)return gather()
   if(m<0)continue
   const t=m>=n?1:0,y=m-t*n
   copy(4,i,t,y);copy(5,i,t,y);O[t][6][y]=S[6][i]
  }
 }
 let checks=0
 function verify(){
  for(let t=0;t<2;t++){
   let j=0
   for(let i=0;i<n;i++){
    if(D[4*i]<=0||(t?B[4*i+3]>.5:B[4*i+3]<.5))continue
    assert.equal(idx[t*n+j],i)
    for(let k=0;k<7;k++){
     const w=k===6?1:4
     for(let r=0;r<w;r++)if(!Object.is(S[k][i*w+r],O[t][k][j*w+r]))throw Error([t,i,j,k,r])
    }
    j++
   }
   assert.equal(j,length[t])
  }
  checks++
 }
 rebuild();verify()
 const count=length[0]+length[1],removed=n-count
 let first=0
 while(first<n&&D[4*first]>0)first++
 if(process.argv.includes("--fault")){
  dirty.fill(1);const t=map[0]>=n?1:0,j=map[0]%n
  for(const k of [4,5,6]){const w=k===6?1:4;S[k][0]+=2;scatter();assert.notEqual(S[k][0],O[t][k][j*w]);gather();verify()}
  B[3]=1-B[3];gather();assert.equal(idx[t*n],0);assert.equal(B[3],t);rebuild();verify()
  S[0][0]++;gather();assert.notEqual(S[0][0],O[1-t][0][0]);rebuild();verify()
  console.log({n,holes,omittedUpdates:3,staleClass:1,staleStatic:1,repaired:checks-1});return
 }
 const times=[[],[],[]],ops=[rebuild,gather,scatter]
 for(let f=0;f<120;f++){
  for(let j=0;j<dirty.length;j++){
   const i=dirty[j]=Math.floor(rand()*n)
   for(let k=4;k<=5;k++)for(let r=0;r<4;r++)S[k][i*4+r]=rand()
   S[6][i]=f
  }
  // Rotate order. Check first operation before any other can repair it.
  for(let j=0;j<3;j++){
   const k=(f+j)%3,start=performance.now();ops[k]();const ms=performance.now()-start
   if(f>=30)times[k].push(ms)
   if(!j&&f%10<3)verify()
  }
 }
 // Structural churn, partial failure control and tie fallback.
 let stale=false
 D[0]=0;gather();stale=idx[0]===0&&length[0]>0||idx[n]===0&&length[1]>0
 assert(stale);rebuild();verify()
 for(const style of [0,1,.5]){
  D[0]=1;B[3]=style;S[0][0]+=1;rebuild();verify()
  dirty[dirty.length-1]=0;S[6][0]++;S[4][2]++;scatter();verify()
 }
 for(let f=0;f<12;f++){
  for(let j=0;j<64;j++){const i=Math.floor(rand()*n);D[4*i]=rand()<.4?0:1;B[4*i+3]=rand()<.5?1:0;S[0][4*i]++}
  rebuild();verify()
 }
 D.fill(0);rebuild();verify()
 const ms=times.map(a=>{a.sort((a,b)=>a-b);return [a[44],a[85],a[89]].map(x=>+x.toFixed(4))})
 console.log(JSON.stringify({n,holes,removed,first,count,triangles:[24*n,count*12],motionBytes:[32*n,32*count],extraReserved:212*n+4*dirty.length,checks,stale,ms}))
}
for(const n of [28000,56000])for(const h of [0,.25,.75])run(n,h)
/*
# M4 / M7 双网格中间空槽与稳定分类 · Astra 独立验证
2026-12-26 洛杉矶。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，night-gpt 起点 a1301b2。Kevin 指定补测，承接自己的 m4-prefix-window，供 Claude 审阅。未使用外部实验数据。
在基线根目录运行 node reports/night/gpt/m4-compact/verify.cjs game/bldg.js 两次，再加 --fault 一次。解压后可将脚本路径替换为实际位置。Node 24.24.0。首次在错误目录调用了旧测试，ENOENT，已还原旧临时结果并在隔离目录重跑。初测 results/repeat，新增故障注入分支后以 final1/final2 为准。
依据 bldg.js 109–141、197–223、2885–2925 的属性和过滤条件建立独立合成模型。iD.x<=0 排除，iB.w 低于或高于 0.5 分两类，等于时两边保留。同类严格按物理槽号递增，物理数据不重排。每次运行六组各57轮检查排序和七组属性，含中间删除、复用、换类、清场。stale=true 为故意漏重建的阳性对照。fault 另注入每组五次遗漏，动态漏写靠全动态复制恢复，换类及静态漏写靠重建恢复。
ms 依次为全重建、按稳定索引复制 P/Q/T、随机有放回抽取 n 的 5% 次复制 P/Q/T。各列下中位数、p95、最大值，预热30轮后90轮轮换顺序。只量额外 CPU 操作，未含脏集构建、原物理同步、GPU 上传或渲染。motionBytes 只算 P/Q 前缀，triangles 是两网格每实例12三角形单遍理论提交，不计额外裁剪。extraReserved 为本例输出双满容量及索引和脏表字节，不含 GPU。
56000 槽、14049 个中间空槽时，末槽还活着，截尾无效。理论提交 1344000→503412，代价是额外 11883200 字节。全重建中位 3.485/4.2296 ms，动态 0.8866/1.0002，抽样脏集 0.279/0.3152。放弃每帧全重排。下一步审查所有直接写入点，再决定能否可靠追踪脏槽及结构变化。未验证实景分布、真实画面、跨渲染阶段一致性和净收益，无游戏补丁。
results
v24.24.0 linux x64
{"n":28000,"holes":0,"removed":0,"first":28000,"count":28000,"triangles":[672000,336000],"motionBytes":[896000,896000],"extraReserved":5941600,"checks":57,"stale":true,"ms":[[1.473,2.6034,3.9353],[0.2189,0.665,1.5857],[0.0897,0.6535,1.4305]]}
{"n":28000,"holes":0.25,"removed":7055,"first":10,"count":20945,"triangles":[672000,251340],"motionBytes":[896000,670240],"extraReserved":5941600,"checks":57,"stale":true,"ms":[[1.9127,3.4896,4.699],[0.4258,1.2869,1.9379],[0.1133,0.342,1.223]]}
{"n":28000,"holes":0.75,"removed":21012,"first":1,"count":6988,"triangles":[672000,83856],"motionBytes":[896000,223616],"extraReserved":5941600,"checks":57,"stale":true,"ms":[[0.6771,1.7556,2.7731],[0.1347,0.3757,0.8535],[0.0237,0.069,0.1042]]}
{"n":56000,"holes":0,"removed":0,"first":56000,"count":56000,"triangles":[1344000,672000],"motionBytes":[1792000,1792000],"extraReserved":11883200,"checks":57,"stale":true,"ms":[[4.7818,8.1744,10.5032],[1.2114,2.4622,5.8558],[0.3765,1.4411,5.441]]}
{"n":56000,"holes":0.25,"removed":14049,"first":3,"count":41951,"triangles":[1344000,503412],"motionBytes":[1792000,1342432],"extraReserved":11883200,"checks":57,"stale":true,"ms":[[4.8684,7.8233,17.1828],[1.0541,2.4887,4.6075],[0.3399,1.6008,3.2503]]}
{"n":56000,"holes":0.75,"removed":42005,"first":1,"count":13995,"triangles":[1344000,167940],"motionBytes":[1792000,447840],"extraReserved":11883200,"checks":57,"stale":true,"ms":[[1.6722,2.8361,4.6551],[0.3488,0.8788,2.5775],[0.0995,0.3546,0.4766]]}
repeat
v24.24.0 linux x64
{"n":28000,"holes":0,"removed":0,"first":28000,"count":28000,"triangles":[672000,336000],"motionBytes":[896000,896000],"extraReserved":5941600,"checks":57,"stale":true,"ms":[[1.1146,2.2083,4.3034],[0.1982,0.444,2.0001],[0.0643,0.1857,0.2927]]}
{"n":28000,"holes":0.25,"removed":7055,"first":10,"count":20945,"triangles":[672000,251340],"motionBytes":[896000,670240],"extraReserved":5941600,"checks":57,"stale":true,"ms":[[2.0048,4.14,7.4727],[0.4819,1.8154,3.5341],[0.1245,0.3839,0.4769]]}
{"n":28000,"holes":0.75,"removed":21012,"first":1,"count":6988,"triangles":[672000,83856],"motionBytes":[896000,223616],"extraReserved":5941600,"checks":57,"stale":true,"ms":[[0.6708,1.3691,2.1825],[0.1335,0.3585,0.7979],[0.0261,0.0715,1.5762]]}
{"n":56000,"holes":0,"removed":0,"first":56000,"count":56000,"triangles":[1344000,672000],"motionBytes":[1792000,1792000],"extraReserved":11883200,"checks":57,"stale":true,"ms":[[5.0436,8.2522,9.4461],[1.3422,3.114,3.4176],[0.3901,0.8178,2.5904]]}
{"n":56000,"holes":0.25,"removed":14049,"first":3,"count":41951,"triangles":[1344000,503412],"motionBytes":[1792000,1342432],"extraReserved":11883200,"checks":57,"stale":true,"ms":[[3.7013,5.7648,7.0476],[0.8618,1.1922,3.8078],[0.3094,0.5301,3.1876]]}
{"n":56000,"holes":0.75,"removed":42005,"first":1,"count":13995,"triangles":[1344000,167940],"motionBytes":[1792000,447840],"extraReserved":11883200,"checks":57,"stale":true,"ms":[[1.5216,3.005,6.4613],[0.3284,0.8216,1.362],[0.0868,0.3746,1.1342]]}
final1
v24.24.0 linux x64
{"n":28000,"holes":0,"removed":0,"first":28000,"count":28000,"triangles":[672000,336000],"motionBytes":[896000,896000],"extraReserved":5941600,"checks":57,"stale":true,"ms":[[1.0815,3,6.2196],[0.2145,0.4893,3.191],[0.0672,0.2533,0.3974]]}
{"n":28000,"holes":0.25,"removed":7055,"first":10,"count":20945,"triangles":[672000,251340],"motionBytes":[896000,670240],"extraReserved":5941600,"checks":57,"stale":true,"ms":[[1.886,3.9422,26.6525],[0.4817,1.0798,2.4865],[0.0939,0.3301,1.2685]]}
{"n":28000,"holes":0.75,"removed":21012,"first":1,"count":6988,"triangles":[672000,83856],"motionBytes":[896000,223616],"extraReserved":5941600,"checks":57,"stale":true,"ms":[[0.6634,0.8297,3.6833],[0.1364,0.2975,2.4859],[0.022,0.0938,0.2442]]}
{"n":56000,"holes":0,"removed":0,"first":56000,"count":56000,"triangles":[1344000,672000],"motionBytes":[1792000,1792000],"extraReserved":11883200,"checks":57,"stale":true,"ms":[[4.5393,5.6111,10.7454],[1.2361,1.7214,2.3957],[0.3644,0.5683,1.2123]]}
{"n":56000,"holes":0.25,"removed":14049,"first":3,"count":41951,"triangles":[1344000,503412],"motionBytes":[1792000,1342432],"extraReserved":11883200,"checks":57,"stale":true,"ms":[[3.485,4.2591,7.249],[0.8866,1.3577,4.2275],[0.279,0.4503,0.6757]]}
{"n":56000,"holes":0.75,"removed":42005,"first":1,"count":13995,"triangles":[1344000,167940],"motionBytes":[1792000,447840],"extraReserved":11883200,"checks":57,"stale":true,"ms":[[1.7462,3.2181,4.8152],[0.3422,0.7758,1.7304],[0.0952,0.3178,0.6061]]}
final2
v24.24.0 linux x64
{"n":28000,"holes":0,"removed":0,"first":28000,"count":28000,"triangles":[672000,336000],"motionBytes":[896000,896000],"extraReserved":5941600,"checks":57,"stale":true,"ms":[[1.236,1.7568,3.633],[0.2311,0.3939,1.197],[0.0572,0.152,0.2554]]}
{"n":28000,"holes":0.25,"removed":7055,"first":10,"count":20945,"triangles":[672000,251340],"motionBytes":[896000,670240],"extraReserved":5941600,"checks":57,"stale":true,"ms":[[1.7481,3.0787,5.9152],[0.4564,1.0769,2.0678],[0.0963,0.3471,2.1063]]}
{"n":28000,"holes":0.75,"removed":21012,"first":1,"count":6988,"triangles":[672000,83856],"motionBytes":[896000,223616],"extraReserved":5941600,"checks":57,"stale":true,"ms":[[0.7245,1.0149,1.975],[0.1376,0.2608,0.3197],[0.0228,0.063,0.158]]}
{"n":56000,"holes":0,"removed":0,"first":56000,"count":56000,"triangles":[1344000,672000],"motionBytes":[1792000,1792000],"extraReserved":11883200,"checks":57,"stale":true,"ms":[[4.9608,8.3084,9.6065],[1.2747,2.3211,5.5854],[0.3433,0.7345,2.5452]]}
{"n":56000,"holes":0.25,"removed":14049,"first":3,"count":41951,"triangles":[1344000,503412],"motionBytes":[1792000,1342432],"extraReserved":11883200,"checks":57,"stale":true,"ms":[[4.2296,7.9203,15.1968],[1.0002,2.3415,4.2536],[0.3152,0.6896,2.1462]]}
{"n":56000,"holes":0.75,"removed":42005,"first":1,"count":13995,"triangles":[1344000,167940],"motionBytes":[1792000,447840],"extraReserved":11883200,"checks":57,"stale":true,"ms":[[1.5112,2.0857,2.4785],[0.3052,0.6176,1.1387],[0.08,0.2111,1.0436]]}
fault
v24.24.0 linux x64
{
  n: 28000,
  holes: 0,
  omittedUpdates: 3,
  staleClass: 1,
  staleStatic: 1,
  repaired: 5
}
{
  n: 28000,
  holes: 0.25,
  omittedUpdates: 3,
  staleClass: 1,
  staleStatic: 1,
  repaired: 5
}
{
  n: 28000,
  holes: 0.75,
  omittedUpdates: 3,
  staleClass: 1,
  staleStatic: 1,
  repaired: 5
}
{
  n: 56000,
  holes: 0,
  omittedUpdates: 3,
  staleClass: 1,
  staleStatic: 1,
  repaired: 5
}
{
  n: 56000,
  holes: 0.25,
  omittedUpdates: 3,
  staleClass: 1,
  staleStatic: 1,
  repaired: 5
}
{
  n: 56000,
  holes: 0.75,
  omittedUpdates: 3,
  staleClass: 1,
  staleStatic: 1,
  repaired: 5
}
*/
