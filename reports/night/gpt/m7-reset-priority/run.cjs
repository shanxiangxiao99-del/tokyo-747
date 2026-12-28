const gate=true
// M4 + M7 | node verify.cjs game/bldg.js game/city.js
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)
let seed=747
function rand(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
const city=fs.readFileSync(process.argv[3],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(city)+'\0'+city).digest('hex'),'da96b5f899fbc69eb3ccefbbe0cc82bf33b99872')
assert(city.includes('a[i + 7] < 0.5')&&src.includes('st: r.B[o + 3]'))
const pack=Function('a',city.slice(city.indexOf('    const n = a.length / 9,',city.indexOf('  const inst =')),city.indexOf('    const g = new THREE.InstancedBufferGeometry();',city.indexOf('  const inst =')))+'return B[3]')
for(const s of [.5-2**-25,.5-2**-27,.5,.5+2**-26,.5+2**-24]){
 const w=pack([0,0,1,1,1,0,0,s,0]);console.log(s,w,Number(!(w<.5))+Number(!(w>.5)))
 assert.equal(w,Math.fround(s))
}
const N=56000, sizes=[56000,8192,4096,2048], widths=[4,4,4,4,4,4,1]
const array=()=>widths.map(w=>new Uint32Array(N*w))
const S=array(),B=new Float32Array(S[1].buffer),D=new Float32Array(S[3].buffer)
const dyn=new Int32Array(2800);let edit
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
function ends(cap,anchor,unsafe=false){
 const A=widths.map(w=>new Uint32Array(cap*w)),id=new Uint16Array(cap)
 let previous=-1,end=0,moves=0,left=0,right=cap,bytes=0,skip=false
 function step(meta){
  let l=0,r=cap,first=0,central=false
  if(meta?.counts){l=meta.l;r-=meta.r;first=meta.first}else for(let i=0;i<N;i++)if(D[i*4]>0){
   const v=B[i*4+3]
   if(!(v<.5))l++
   if(!(v>.5)){r--;if(anchor===2&&i<N/2)first++}
  }
  if(meta)central=meta.central;else if(anchor===2&&gate)for(let i=N/4;i<3*N/4;i++)if(flags[i]===2){central=true;break}
  skip=l>r
  if(skip){left=0;right=cap;end=0;previous=-1;return}
  const want=anchor===2&&!central&&previous>=0?right+(previous-first):right
  const start=!anchor?r:want>=l&&want<=r?want:(l+r)>>>1
  previous=first
  if(start!==right)moves++
  let a=0,b=start
  function push(i,j,valid){
   const full=!valid||id[j]!==i||flags[i]===2
   if(!full&&!flags[i])return
   id[j]=i
   for(let k=full?0:4;k<6;k++){
    const x=i*4,y=j*4,u=S[k],v=A[k]
    v[y]=u[x];v[y+1]=u[x+1];v[y+2]=u[x+2];v[y+3]=u[x+3]
   }
   A[6][j]=S[6][i];bytes+=full?100:36
  }
  for(let i=0;i<N;i++)if(D[i*4]>0){
   const v=B[i*4+3]
   if(!(v<.5)){push(i,a,a<left);a++}
   if(!(v>.5)){push(i,b,b>=right&&(unsafe||b<end));b++}
  }
  assert.equal(a,l);assert.equal(b,start+cap-r);left=l;right=start;end=b
 }
 function verify(cnt){
  if(skip){assert(cnt[0]+cnt[1]>cap);return 2*N}
  assert.deepEqual([left,end-right],cnt)
  for(let t=0;t<2;t++){
   const j=t?right:0
   for(let c=0;c<cnt[t];c++)if(id[j+c]!==ids[t][c])throw Error('order')
   for(let k=0;k<7;k++){
    const w=widths[k]*4
    if(Buffer.compare(Buffer.from(A[k].buffer,j*w,cnt[t]*w),Buffer.from(ref[t][k].buffer,0,cnt[t]*w)))throw Error('stale')
   }
  }
  return left+end-right
 }
 return {invalidate(){left=0;right=cap;end=0;previous=-1},step,verify,bytes:()=>bytes,moves:()=>moves}
}
const lines=(a,b)=>src.split('\n').slice(a-1,b).join('\n')
for(const mode of (process.argv.includes("--reverse")?["invalidate","flags","downgrade","lost"]:["lost","downgrade","flags","invalidate"])){
 const cap=N*9/8
 const ST=new Uint8Array(N),crkQueued=new Uint8Array(N),vec=()=>new Float32Array(N*4)
 const Bd={at:Object.fromEntries(['iA','iB','iC','iD','iP','iQ'].map(k=>[k,{array:vec()}])),tm:{array:vec()}}
 const ctx={MAXP:N,Bd,ST,crkQueued,G:{t:7},OWN:Array(N),unqueueCrack:n=>crkQueued[n]=0}
 for(const k of ['X','H','Q','V','W','TY','AGE','RT','MS'])ctx[k]=vec()
 Object.values(Bd.at).forEach((a,k)=>a.array=new Float32Array(S[k].buffer))
 Bd.tm.array=new Float32Array(S[6].buffer)
 S.forEach(a=>a.fill(0));flags.fill(0)
 const good=[0,0,0],naive=[0,0,0]
 function adjust(n,s,arr){
  if(!(D[n*4]>0))return
  const w=B[4*n+3]
  if(!(w<.5))arr[0]+=s
  if(!(w>.5)){arr[1]+=s;if(n<N/2)arr[2]+=s}
 }
 function remove(n){adjust(n,-1,good);adjust(n,-1,naive)}
 function add(n){flags[n]=2;adjust(n,1,good);adjust(n,1,naive)}
 const code=lines(243,350).replace('used = Math.max','adjust(n,-1,good);used = Math.max').replace('ST[n] = st;','add(n);ST[n] = st;').replace('unqueueCrack(n);','remove(n);unqueueCrack(n);')
 const api=Function('ctx','adjust','good','remove','add','const {'+Object.keys(ctx)+'}=ctx;let used=0,head=0;'+code+';return {piece,kill,settle(n){'+lines(2423,2425)+'},reset(){'+lines(3065,3072)+'}}')(ctx,adjust,good,remove,add)
 const b={x:1,z:0,c:1,s:0,w:2,d:3,h:4,sd:1,a:0,y0:0,fh:3,burn:0,brk:0}
 function birth(st){b.st=st;return api.piece(b,1,0,0,0,1,1,1,1,2,0)}

 const m=ends(cap,2),times=[],counts=[]
 for(let f=0;f<48;f++){
  flags.fill(0);b.x=ctx.G.t=f+1
  const t=performance.now()
  if(f%8===0||f%8===1){
   api.reset();good.fill(0)
   if(mode==='invalidate')m.invalidate()
   for(let i=0;i<N;i++)assert.equal(birth(i<N/8?.5+2**-27:i%2),i)
   if(mode==='invalidate'||mode==='lost')flags.fill(0)
  }else if(f%8===2){
   for(let i=0;i<300;i++)api.settle(i)
   for(let i=0;i<300;i++)assert.equal(birth(.5),i)
  }else if(f%8===3){
   for(let i=0;i<400;i++)api.kill(9000+i)
  }else if(f%8===4){
   for(let i=0;i<400;i++)birth(.5)
  }else if(f%8===5){
   for(let i=0;i<400;i++)api.kill(9000+i)
  }else if(f%8===6){
   for(let i=0;i<400;i++)birth(i%2)
  }else{
   for(let i=0;i<300;i++)api.kill(300+i)
  }
  for(let j=0;j<2800;j++){
   const i=j*17
   Bd.at.iP.array[i*4+1]=f+2
   if(mode==='downgrade')flags[i]=1
   else flags[i]||=1
  }
  m.step({counts:true,l:good[0],r:good[1],first:good[2],central:true})
  times.push(Math.round((performance.now()-t)*1000))
  const cnt=reference()
  assert.deepEqual(cnt,good.slice(0,2))
  counts.push(cnt[0]+cnt[1])
  if(f===1&&(mode==='lost'||mode==='downgrade')){
   assert.throws(()=>m.verify(cnt),/stale/);console.log(mode,'stale caught');break
  }
  m.verify(cnt)
 }
 if(times.length===48){
  console.log(times.join(','));console.log(mode,counts.slice(0,8),m.bytes(),times.filter((_,i)=>i%8<2).slice(2).sort((a,b)=>a-b)[4])
 }
}
/*
M7/M4 Astra，main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。接本人 f583c87 与 2aecb37。
node reports/night/gpt/m7-reset-priority/run.cjs game/bldg.js game/city.js
raw 默认，追加 --reverse 反向顺序。实际 slot、piece、kill、落定入队和清池片段，模拟数组、裂纹取消及动态写入；固定 central=true 隔离重置变量。每八步两次同类满池重建、静止回收、挖400中间槽、双类回填超过63000、挖空恢复、单类回填、再挖300；每步2800次位置写入。
lost 重建后丢新生标记，downgrade 移动覆盖新生标记，均在第二步计数正确时出现旧属性。flags 保留完整标记优先级，invalidate 在清池时作废两端有效区间，即使重建后清标记也正确。两轮有效策略192步核对双类计数，168步逐项比序号和七属性，24步超容仅核验回退条件。两者每轮累计复制207860736字节。每组先列48步微秒（含构建、断言分配号、压实，不含参考与渲染），再列首周期计数、累计复制字节、去首周期后重建步下中位。正反差距大，不能认定提速。仅原型风险，无主线缺陷结论、GPU或游戏补丁。建议重置作废旧区间，正常复用仍须保留新生标记。
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
lost stale caught
downgrade stale caught
61713,24904,2019,4169,256,5603,3832,2678,27676,21884,1874,2910,237,6627,2284,2855,21744,20472,1008,2161,394,3121,2395,2751,20821,23932,2208,5837,242,5204,4194,6339,23604,19373,772,3704,107,2986,4073,3348,17134,21944,719,3096,107,3683,2218,2928
flags [
  63000, 63000,
  63000, 62600,
  63400, 62600,
  63000, 62400
] 207860736 21744
21270,11266,3485,4763,578,5707,3008,2529,17835,18693,679,3846,70,3073,3199,2489,10187,10971,676,3478,189,4224,3868,4403,10754,15962,784,7609,85,4788,2177,2868,10035,9177,666,1928,67,2379,3110,3318,10466,12735,929,2354,66,4429,4582,3760
invalidate [
  63000, 63000,
  63000, 62600,
  63400, 62600,
  63000, 62400
] 207860736 10754
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
83574,25820,5167,3906,297,4232,4687,3366,16296,8389,856,2337,210,3537,8733,3105,8937,11310,431,3614,54,2412,3572,3447,8491,9298,420,1673,93,2269,1985,2194,11298,10310,550,2331,55,2379,1736,2708,7037,7618,430,2142,55,2188,2213,2348
invalidate [
  63000, 63000,
  63000, 62600,
  63400, 62600,
  63000, 62400
] 207860736 8937
25966,19828,1369,2711,700,3518,3075,2840,14750,8416,1218,2614,219,2855,2633,2715,10099,9351,655,1935,71,2528,3121,3042,11393,17598,1450,3730,110,4544,4375,3205,8548,9681,627,2515,69,2338,1937,2420,11617,8004,1096,2294,59,2948,2682,2772
flags [
  63000, 63000,
  63000, 62600,
  63400, 62600,
  63000, 62400
] 207860736 9681
downgrade stale caught
lost stale caught
*/
