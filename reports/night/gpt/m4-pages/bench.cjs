if(process.argv.includes('--span')){
// M4 + M7 | node verify.cjs game/bldg.js
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)
let seed=747
function rand(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
const N=56000, sizes=[56000,8192,4096,2048], widths=[4,4,4,4,4,4,1]
const array=()=>widths.map(w=>new Uint32Array(N*w))
const S=array(),B=new Float32Array(S[1].buffer),D=new Float32Array(S[3].buffer)
const dyn=new Int32Array(2800),edit=new Int32Array(64)
const flags=new Uint8Array(N)
const ref=[array(),array()],ids=[new Int32Array(N),new Int32Array(N)]
function reference(){
 const cnt=[0,0]
 for(let t=0;t<2;t++)for(let i=0;i<N;i++){
  if(D[4*i]<=0||(t?B[4*i+3]>.5:B[4*i+3]<.5))continue
  const j=cnt[t]++;ids[t][j]=i
  for(let k=0;k<7;k++){
   const w=widths[k]
   for(let r=0;r<w;r++)ref[t][k][j*w+r]=S[k][i*w+r]
  }
 }
 return cnt
}
function model(size){
 const L=[],times=[]
 for(let t=0;t<2;t++)for(let lo=0;lo<N;lo+=size){
  const hi=Math.min(N,lo+size),A=widths.map(w=>new Uint32Array((hi-lo)*w))
  L.push({t,lo,hi,A,shadow:A.map(a=>new Uint32Array(a.length)),id:new Int32Array(hi-lo),n:0})
 }
 let copies=0,motion=0,draw=0,spanBytes=0,tight=0
 function put(p,i){
  const j=p.n++,a=4*i,b=4*j
  const full=j>=p.old||p.id[j]!==i||flags[i]===2
  if(!full&&!flags[i])return
  if(full){p.id[j]=i;if(!p.staticHi)p.staticLo=j;p.staticHi=j+1;copies++}else motion++
  if(!p.dynamicHi)p.dynamicLo=j
  p.dynamicHi=j+1
  for(let k=full?0:4;k<6;k++){
   const x=S[k],y=p.A[k]
   y[b]=x[a];y[b+1]=x[a+1];y[b+2]=x[a+2];y[b+3]=x[a+3]
  }
  p.A[6][j]=S[6][i]
 }
 function step(){
  flags.fill(0)
  for(let i=0;i<dyn.length;i++)flags[dyn[i]]=1
  for(let i=0;i<edit.length;i++)flags[edit[i]]=2
  copies=motion=draw=spanBytes=0,tight=0
  for(const p of L){p.old=p.n;p.n=p.staticHi=p.dynamicHi=0}
  for(let k=0;k<L.length/2;k++){
   const a=L[k],b=L[k+L.length/2]
   for(let i=a.lo;i<a.hi;i++){
    if(D[i*4]<=0)continue
    const v=B[i*4+3]
    if(!(v<.5))put(a,i)
    if(!(v>.5))put(b,i)
   }
  }
  for(const p of L){
   if(p.n)draw++
   tight+=(p.staticHi?64*(p.staticHi-p.staticLo):0)+(p.dynamicHi?36*(p.dynamicHi-p.dynamicLo):0)
   spanBytes+=64*p.staticHi+36*p.dynamicHi
  }
 }
 function verify(cnt){
  const cursor=[0,0]
  for(const p of L){
   const t=p.t,c=cursor[t]
   for(let j=0;j<p.n;j++)if(p.id[j]!==ids[t][c+j])throw Error('order')
   for(let k=0;k<7;k++){
    const lo=k<4?p.staticLo:p.dynamicLo,hi=k<4?p.staticHi:p.dynamicHi
    if(hi)p.shadow[k].set(p.A[k].subarray(lo*widths[k],hi*widths[k]),lo*widths[k])
    const bytes=4*widths[k]
    if(Buffer.compare(Buffer.from(p.shadow[k].buffer,0,p.n*bytes),Buffer.from(ref[t][k].buffer,c*bytes,p.n*bytes)))throw Error('data')
   }
   cursor[t]+=p.n
  }
  assert.deepEqual(cursor,cnt)
 }
 const sum=[0,0,0,0,0]
 return {step,verify,record(ms){times.push(ms);[copies,motion,draw,spanBytes,tight].forEach((v,j)=>sum[j]+=v)},
 report(){times.sort((a,b)=>a-b);console.log(JSON.stringify({size,frames:times.length,mean:sum.map(x=>Math.round(x/times.length)),ms:[31,60,63].map(i=>+times[i].toFixed(4))}))}}
}
for(const mode of ['boundary','scatter','same']){
 seed=747
 for(const a of S)for(let j=0;j<a.length;j++)a[j]=rand()*4294967296
 for(let i=0;i<N;i++){D[4*i]=rand()<.25?0:1;B[4*i+3]=rand()<.25?0:1}
 const models=sizes.map(model)
 for(let f=0;f<84;f++){
  for(let j=0;j<dyn.length;j++){
   const i=dyn[j]=Math.floor(rand()*N)
   for(let k=4;k<6;k++)for(let r=0;r<4;r++)S[k][4*i+r]=rand()*4294967296
   S[6][i]=f
  }
  for(let j=0;j<64;j++){
   const i=edit[j]=mode==='scatter'?Math.floor(rand()*N):8192*(1+f%6)-32+j
   S[0][4*i]=f
   if(mode!=='same'){D[4*i]=rand()<.25?0:1;B[4*i+3]=j===0?.5:rand()<.25?0:1}
  }
  for(let j=0;j<4;j++){
   const m=models[(f+j)%4],start=performance.now();m.step();const ms=performance.now()-start
   if(f>=20)m.record(ms)
  }
  const cnt=reference();for(const m of models)m.verify(cnt)
 }
 console.log(mode);for(const m of models)m.report()
 D.fill(0)
 for(let f=0;f<3;f++){
  if(f===1)for(const i of [0,2047,2048,8191,8192,N-1]){D[4*i]=1;B[4*i+3]=.5}
  if(f===2)for(let i=0;i<N;i++)D[i*4]=1
  const cnt=reference();for(const m of models){m.step();m.verify(cnt)}
 }
 console.log('reset/ties/refill OK')
}
}else{
// M4 + M7 | node verify.cjs game/bldg.js
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)
let seed=747
function rand(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
const N=56000, sizes=[56000,8192,4096,2048], widths=[4,4,4,4,4,4,1]
const array=()=>widths.map(w=>new Uint32Array(N*w))
const S=array(),B=new Float32Array(S[1].buffer),D=new Float32Array(S[3].buffer)
const dyn=new Int32Array(2800),edit=new Int32Array(64)
const flags=new Uint8Array(N)
const ref=[array(),array()],ids=[new Int32Array(N),new Int32Array(N)]
function reference(){
 const cnt=[0,0]
 for(let t=0;t<2;t++)for(let i=0;i<N;i++){
  if(D[4*i]<=0||(t?B[4*i+3]>.5:B[4*i+3]<.5))continue
  const j=cnt[t]++;ids[t][j]=i
  for(let k=0;k<7;k++){
   const w=widths[k]
   for(let r=0;r<w;r++)ref[t][k][j*w+r]=S[k][i*w+r]
  }
 }
 return cnt
}
function model(size){
 const L=[],times=[]
 for(let t=0;t<2;t++)for(let lo=0;lo<N;lo+=size){
  const hi=Math.min(N,lo+size),A=widths.map(w=>new Uint32Array((hi-lo)*w))
  L.push({t,lo,hi,A,id:new Int32Array(hi-lo),n:0})
 }
 let copies=0,motion=0,draw=0,spanBytes=0
 function put(p,i){
  const j=p.n++,a=4*i,b=4*j
  const full=j>=p.old||p.id[j]!==i||flags[i]===2
  if(!full&&!flags[i])return
  if(full){p.id[j]=i;p.staticHi=j+1;copies++}else motion++
  p.dynamicHi=j+1
  for(let k=full?0:4;k<6;k++){
   const x=S[k],y=p.A[k]
   y[b]=x[a];y[b+1]=x[a+1];y[b+2]=x[a+2];y[b+3]=x[a+3]
  }
  p.A[6][j]=S[6][i]
 }
 function step(){
  flags.fill(0)
  for(let i=0;i<dyn.length;i++)flags[dyn[i]]=1
  for(let i=0;i<edit.length;i++)flags[edit[i]]=2
  copies=motion=draw=spanBytes=0
  for(const p of L){p.old=p.n;p.n=p.staticHi=p.dynamicHi=0}
  for(let k=0;k<L.length/2;k++){
   const a=L[k],b=L[k+L.length/2]
   for(let i=a.lo;i<a.hi;i++){
    if(D[i*4]<=0)continue
    const v=B[i*4+3]
    if(!(v<.5))put(a,i)
    if(!(v>.5))put(b,i)
   }
  }
  for(const p of L){
   if(p.n)draw++
   spanBytes+=64*p.staticHi+36*p.dynamicHi
  }
 }
 function verify(cnt){
  const cursor=[0,0]
  for(const p of L){
   const t=p.t,c=cursor[t]
   for(let j=0;j<p.n;j++)if(p.id[j]!==ids[t][c+j])throw Error('order')
   for(let k=0;k<7;k++){
    const bytes=4*widths[k]
    if(Buffer.compare(Buffer.from(p.A[k].buffer,0,p.n*bytes),Buffer.from(ref[t][k].buffer,c*bytes,p.n*bytes)))throw Error('data')
   }
   cursor[t]+=p.n
  }
  assert.deepEqual(cursor,cnt)
 }
 const sum=[0,0,0,0]
 return {step,verify,record(ms){times.push(ms);[copies,motion,draw,spanBytes].forEach((v,j)=>sum[j]+=v)},
 report(){times.sort((a,b)=>a-b);console.log(JSON.stringify({size,frames:times.length,mean:sum.map(x=>Math.round(x/times.length)),ms:[31,60,63].map(i=>+times[i].toFixed(4))}))}}
}
for(const mode of ['boundary','scatter','same']){
 seed=747
 for(const a of S)for(let j=0;j<a.length;j++)a[j]=rand()*4294967296
 for(let i=0;i<N;i++){D[4*i]=rand()<.25?0:1;B[4*i+3]=rand()<.25?0:1}
 const models=sizes.map(model)
 for(let f=0;f<84;f++){
  for(let j=0;j<dyn.length;j++){
   const i=dyn[j]=Math.floor(rand()*N)
   for(let k=4;k<6;k++)for(let r=0;r<4;r++)S[k][4*i+r]=rand()*4294967296
   S[6][i]=f
  }
  for(let j=0;j<64;j++){
   const i=edit[j]=mode==='scatter'?Math.floor(rand()*N):8192*(1+f%6)-32+j
   S[0][4*i]=f
   if(mode!=='same'){D[4*i]=rand()<.25?0:1;B[4*i+3]=j===0?.5:rand()<.25?0:1}
  }
  for(let j=0;j<4;j++){
   const m=models[(f+j)%4],start=performance.now();m.step();const ms=performance.now()-start
   if(f>=20)m.record(ms)
  }
  const cnt=reference();for(const m of models)m.verify(cnt)
 }
 console.log(mode);for(const m of models)m.report()
 D.fill(0)
 for(let f=0;f<3;f++){
  if(f===1)for(const i of [0,2047,2048,8191,8192,N-1]){D[4*i]=1;B[4*i+3]=.5}
  if(f===2)for(let i=0;i<N;i++)D[i*4]=1
  const cnt=reference();for(const m of models){m.step();m.verify(cnt)}
 }
 console.log('reset/ties/refill OK')
}
}
/*
# M4/M7 建筑碎件分类分页 CPU 与按页传输范围
2026-12-26 洛杉矶，main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。Kevin 指定补测，续自己的 54da738。未用其他组数据。供 Claude 审阅，Kevin 决定。
Node 24.24.0 基线根目录执行 node reports/night/gpt/m4-pages/bench.cjs game/bldg.js 两次，再追加 --span 一次。解压可按实际位置调整脚本。源码校验后独立模拟分类，未执行游戏。
56000 槽约四分之一为空。每轮修改 2800 个随机动态槽（有放回），另写64个静态槽。boundary 横跨8192倍数边界，每侧32个；scatter 随机散布；same 跨界但保持类别和存活。每页每类独立存七数组和原槽号。槽号或静态变化复制100字节，动态仅36字节。分类阈值恰为0.5时双边保留。每种分布20轮预热、64轮计时，轮换执行顺序。逐帧核对两类全局顺序及七数组有效段，另查清场、双类边界、重填。每次脚本 3×4×87=1044 项，三次全过。
mean 为每轮平均全复制数、仅动态复制数、理论非空绘制批次、静态与动态各自前缀字节。--span 第五列为分别从首个改动到最后改动的字节，另维护接收端镜像，只复制该段后验证。ms 为下中位、p95、最大，含标记、扫描、复制和范围计算，不含生成、镜像传输、校验、GPU。第三轮有额外统计，仅用作范围核验。
跨界组 56000→8192 分页，中位 2.0794→1.5321、2.3459→1.6194 ms。散布组 2.6014→2.5193、2.6241→2.5991，第一轮 p95 反升。保持分类时中位方向不一。批次2→14。8192 跨界组前缀2252747→首尾段1851597字节，散布4108817→3635090。此对照比较两种压实方式，不能外推为主线提速。
不建议统一启用分页。下一步对照跨帧跳过上传时各页积累的脏区与清场复用。未覆盖真实槽位分布、驱动、材质排序、画面与额外 GPU 内存，无生产补丁。
v24.24.0 linux x64
boundary
{"size":56000,"frames":64,"mean":[18416,1152,2,4090462],"ms":[2.0794,4.577,5.6152]}
{"size":8192,"frames":64,"mean":[5541,1779,14,2252747],"ms":[1.5321,2.8257,5.9567]}
{"size":4096,"frames":64,"mean":[2861,1911,28,1874964],"ms":[1.4976,2.7493,3.947]}
{"size":2048,"frames":64,"mean":[1449,1980,56,1666901],"ms":[1.4051,3.5196,4.0885]}
reset/ties/refill OK
scatter
{"size":56000,"frames":64,"mean":[36286,284,2,4205107],"ms":[2.6014,3.8943,4.2053]}
{"size":8192,"frames":64,"mean":[26220,776,14,4108817],"ms":[2.5193,5.3752,8.8708]}
{"size":4096,"frames":64,"mean":[19996,1078,28,3837877],"ms":[2.1281,3.5016,13.0269]}
{"size":2048,"frames":64,"mean":[13811,1378,56,3346970],"ms":[1.9483,2.9619,8.6524]}
reset/ties/refill OK
same
{"size":56000,"frames":64,"mean":[48,2044,2,2913525],"ms":[0.9696,3.0856,3.8655]}
{"size":8192,"frames":64,"mean":[48,2044,14,1899670],"ms":[0.9835,3.7697,3.9396]}
{"size":4096,"frames":64,"mean":[48,2044,28,1693545],"ms":[1.0243,2.8276,6.2119]}
{"size":2048,"frames":64,"mean":[48,2044,56,1575526],"ms":[1.0684,2.5658,3.9618]}
reset/ties/refill OK
v24.24.0 linux x64
boundary
{"size":56000,"frames":64,"mean":[18416,1152,2,4090462],"ms":[2.3459,4.6591,5.2289]}
{"size":8192,"frames":64,"mean":[5541,1779,14,2252747],"ms":[1.6194,3.9914,6.2217]}
{"size":4096,"frames":64,"mean":[2861,1911,28,1874964],"ms":[1.5236,4.0139,5.3931]}
{"size":2048,"frames":64,"mean":[1449,1980,56,1666901],"ms":[1.6102,3.8702,6.4352]}
reset/ties/refill OK
scatter
{"size":56000,"frames":64,"mean":[36286,284,2,4205107],"ms":[2.6241,7.1653,21.897]}
{"size":8192,"frames":64,"mean":[26220,776,14,4108817],"ms":[2.5991,5.388,8.7616]}
{"size":4096,"frames":64,"mean":[19996,1078,28,3837877],"ms":[2.3702,5.604,10.2306]}
{"size":2048,"frames":64,"mean":[13811,1378,56,3346970],"ms":[2.0106,4.8259,7.0348]}
reset/ties/refill OK
same
{"size":56000,"frames":64,"mean":[48,2044,2,2913525],"ms":[0.9856,1.3413,2.2549]}
{"size":8192,"frames":64,"mean":[48,2044,14,1899670],"ms":[0.9494,1.4756,2.82]}
{"size":4096,"frames":64,"mean":[48,2044,28,1693545],"ms":[0.9803,1.7067,4.1759]}
{"size":2048,"frames":64,"mean":[48,2044,56,1575526],"ms":[1.019,1.8417,2.4654]}
reset/ties/refill OK
v24.24.0 linux x64
boundary
{"size":56000,"frames":64,"mean":[18416,1152,2,4090462,2690064],"ms":[2.4551,4.6409,23.5916]}
{"size":8192,"frames":64,"mean":[5541,1779,14,2252747,1851597],"ms":[1.9954,4.8813,6.3061]}
{"size":4096,"frames":64,"mean":[2861,1911,28,1874964,1660526],"ms":[1.7113,4.8999,68.8615]}
{"size":2048,"frames":64,"mean":[1449,1980,56,1666901,1531047],"ms":[1.698,4.1044,6.676]}
reset/ties/refill OK
scatter
{"size":56000,"frames":64,"mean":[36286,284,2,4205107,4142268],"ms":[2.995,5.8049,7.2459]}
{"size":8192,"frames":64,"mean":[26220,776,14,4108817,3635090],"ms":[2.448,4.765,5.5495]}
{"size":4096,"frames":64,"mean":[19996,1078,28,3837877,3130808],"ms":[2.2968,5.6713,31.9292]}
{"size":2048,"frames":64,"mean":[13811,1378,56,3346970,2532619],"ms":[2.24,4.5061,8.6028]}
reset/ties/refill OK
same
{"size":56000,"frames":64,"mean":[48,2044,2,2913525,1513470],"ms":[1.0994,2.8642,3.0499]}
{"size":8192,"frames":64,"mean":[48,2044,14,1899670,1498958],"ms":[1.2454,2.6322,3.2311]}
{"size":4096,"frames":64,"mean":[48,2044,28,1693545,1479500],"ms":[1.1265,2.3988,2.9136]}
{"size":2048,"frames":64,"mean":[48,2044,56,1575526,1440076],"ms":[1.1541,3.6302,4.542]}
reset/ties/refill OK
*/
