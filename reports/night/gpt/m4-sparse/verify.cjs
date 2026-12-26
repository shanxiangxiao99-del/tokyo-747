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
function model(size,parts,threshold=-1,cap=Infinity,fast=false){
 const L=[],np=Math.ceil(N/size),dirty=new Uint8Array(np)
 const rank=fast?new Uint16Array(2*N):null
 const timings=[[],[],[],[]], queue=new Uint32Array(4*110)
 for(let t=0;t<2;t++)for(let lo=0;lo<N;lo+=size){
  const hi=Math.min(N,lo+size),A=widths.map(w=>new Uint32Array((hi-lo)*w))
  L.push({ranges:new Uint16Array(4*Math.max(1,parts)),t,lo,hi,A,shadow:A.map(a=>new Uint32Array(a.length)),id:new Int32Array(hi-lo),n:0})
 }
 let copies=0,motion=0,draw=0,spanBytes=0,tight=0
 function put(p,i,j){
  const a=4*i,b=4*j
  const full=j>=p.old||p.id[j]!==i||flags[i]===2
  if(!full&&!flags[i])return
  mark(p,j,full)
  if(full){p.id[j]=i;if(!p.staticHi)p.staticLo=j;p.staticHi=j+1;copies++}else motion++
  if(!p.dynamicHi)p.dynamicLo=j
  p.dynamicHi=j+1
  for(let k=full?0:4;k<6;k++){
   const x=S[k],y=p.A[k]
   y[b]=x[a];y[b+1]=x[a+1];y[b+2]=x[a+2];y[b+3]=x[a+3]
  }
  p.A[6][j]=S[6][i]
 }
 function step(reset){
  const t0=performance.now()
  dirty.fill(reset?1:0)
  for(let j=0;j<edit.length;j++)dirty[Math.floor(edit[j]/size)]=1
  flags.fill(0)
  for(let i=0;i<dyn.length;i++)flags[dyn[i]]=1
  for(let i=0;i<edit.length;i++)flags[edit[i]]=2
  const t1=performance.now()
  copies=motion=draw=spanBytes=0,tight=0
  for(const p of L){p.old=p.n;p.staticHi=p.dynamicHi=0}
  for(let k=0;k<L.length/2;k++){
   const a=L[k],b=L[k+L.length/2]
   if(fast&&!dirty[k])continue
   a.n=b.n=0
   for(let i=a.lo;i<a.hi;i++){
    if(D[i*4]<=0)continue
    const v=B[i*4+3]
    if(!(v<.5)){if(fast)rank[i]=a.n;put(a,i,a.n++)}
    if(!(v>.5)){if(fast)rank[N+i]=b.n;put(b,i,b.n++)}
   }
  }
  if(fast)for(let j=0;j<dyn.length;j++){
   const i=dyn[j],k=Math.floor(i/size)
   if(dirty[k]||!flags[i]||D[i*4]<=0)continue
   const v=B[i*4+3]
   if(!(v<.5))put(L[k],i,rank[i])
   if(!(v>.5))put(L[k+np],i,rank[N+i])
   flags[i]=0
  }
  const t2=performance.now()
  timings[0].push(t1-t0);timings[1].push(t2-t1)
 }
 // Two groups per page. Zero hi means clean. Negative control forgets skipped updates.
 const regions=Math.max(1,parts),stride=size/regions
 function mark(p,j,full){
  const R=p.ranges,base=Math.floor(j/stride)*4
  for(let a=base+(full?0:2);a<base+4;a+=2){
   if(!R[a+1]||R[a]>j)R[a]=j
   if(R[a+1]<=j)R[a+1]=j+1
  }
 }
 const stats={fast,parts,threshold,cap:String(cap),checks:0,bad:0,skipped:0,bytes:0,calls:0,peakCalls:0}
 function present(f,cnt,force){
  const t2=performance.now();let calls=0,extra=0
  let budget=cap
  if(cap==='slack'){
   budget=110
   for(let h=0;h<L.length;h++){
    const p=L[h]
    if(!p.n||(!force&&(f+h)%(2+h%4)!==0))continue
    for(let g=0;g<4;g+=2)for(let a=g;a<p.ranges.length;a+=4)
     if(p.ranges[a+1]&&p.ranges[a]<p.n){budget-=g?3:4;break}
   }
  }
  for(let h=0;h<L.length;h++){
   const p=L[h],R=p.ranges
   if(!p.n){R.fill(0);continue} // future growth always rewrites each new rank
   if(!force&&(f+h)%(2+h%4)!==0){
    if(parts===0)R.fill(0)
    stats.skipped++;continue
   }
   stats.checks++
   // Keep at most one gap per group. Threshold is omitted bytes per added call.
   if(threshold>=0)for(let group=0;group<4;group+=2){
    let first=-1,last=0,best=0,left=0,right=0
    for(let a=group;a<R.length;a+=4){
     const lo=R[a],hi=Math.min(R[a+1],p.n)
     R[a+1]=0
     if(hi<=lo)continue
     if(first<0)first=lo
     else if(lo-last>best){best=lo-last;left=last;right=lo}
     last=hi
    }
    if(first<0)continue
    R[group]=first;R[group+1]=last
    const cost=group?3:4
    if(best*(group?12:16)>threshold&&extra+cost<=budget){
     R[group+1]=left;R[group+4]=right;R[group+5]=last
     extra+=cost
    }
   }
   for(let a=0;a<R.length;a+=2){
    const lo=R[a],hi=Math.min(p.n,R[a+1])
    if(hi<=lo)continue
    for(let k=(a%4?4:0);k<(a%4?7:4);k++){
     const w=widths[k]
     const q=calls*4;queue[q]=h;queue[q+1]=k;queue[q+2]=lo*w;queue[q+3]=hi*w
     calls++;stats.bytes+=(hi-lo)*w*4
    }
   }
   R.fill(0)
  }
  const dt=performance.now()-t2
  timings[2].push(dt);timings[3].push(timings[0].at(-1)+timings[1].at(-1)+dt)
  assert(calls<=110)
  for(let q=0;q<calls*4;q+=4){
   const p=L[queue[q]],k=queue[q+1],lo=queue[q+2],hi=queue[q+3]
   p.shadow[k].set(p.A[k].subarray(lo,hi),lo)
  }
  const cursor=[0,0]
  for(let h=0;h<L.length;h++){
   const p=L[h],t=p.t,c=cursor[t];cursor[t]+=p.n
   for(let j=0;j<p.n;j++)if(p.id[j]!==ids[t][c+j])throw Error('order')
   if(!force&&(f+h)%(2+h%4)!==0)continue
   for(let k=0;k<7;k++){
    const w=4*widths[k]
    if(Buffer.compare(Buffer.from(p.shadow[k].buffer,0,p.n*w),Buffer.from(ref[t][k].buffer,c*w,p.n*w))){
     stats.bad++;break
    }
   }
  }
  assert.deepEqual(cursor,cnt)
  stats.calls+=calls;stats.peakCalls=Math.max(stats.peakCalls,calls)
 }
 return {step,present,stats,timings}
}
for(const mode of (process.argv.includes('--wide')?['wide']:['ends','scattered','dense'])){
 seed=747
 const models=[model(8192,1),model(8192,8,4096,'slack'),model(8192,8,4096,'slack',true)]
 for(const a of S)for(let j=0;j<a.length;j++)a[j]=rand()*4294967296
 for(let f=0;f<81;f++){
  if(f===0||f===41)for(let i=0;i<N;i++){D[4*i]=rand()<.25?0:1;B[4*i+3]=rand()<.5?1:0}
  if(f===40)D.fill(0)
  if(f===60)for(let i=8192;i<16384;i++)D[4*i]=0
  if(f===62)for(let i=8192;i<16384;i++){D[4*i]=1;B[4*i+3]=.5}
  const m=mode==='dense'?2800:64
  for(let j=0;j<m;j++){
   const i=dyn[j]=mode==='ends'?8192*(j%6)+(j%12<6?j:8191-j):Math.floor(rand()*N)
   S[4][i*4+3]++;S[5][i*4+1]++;S[6][i]++
  }
  dyn.fill(dyn[0],m)
  for(let j=0;j<64;j++){
   const i=edit[j]=mode==="wide"?Math.floor(rand()*N):8192*(f%6+1)-32+j
   S[0][4*i]++
   if(mode==='wide'||f%7===0){D[4*i]=rand()<.25?0:1;B[4*i+3]=rand()<.5?1:0}
  }
  const cnt=reference()
  for(let j=0;j<3;j++){
   const m=models[(j+f)%3]
   m.step([0,40,41,60,62].includes(f)&&!(((f===60&&process.argv.includes("--masked"))||(f===62&&process.argv.includes("--fault")))));m.present(f,cnt,f===0||f===80)
  }
  assert(models.at(-1).stats.peakCalls<=110)
 }
 for(const k of ['checks','calls','bytes','peakCalls'])assert.equal(models[1].stats[k],models[2].stats[k])
 for(const {stats,timings} of models){
  stats.ms=timings.map(a=>{const b=a.slice(18).sort((x,y)=>x-y);return [b[31],b[59],b[62]].map(v=>+v.toFixed(5))})
  console.log(mode,JSON.stringify(stats))
  if(stats.parts)assert.equal(stats.bad,0);else assert(stats.bad>0)
 }
}
/*
# M4 / M7 建筑碎件按页复用分类位置
2026-12-26 洛杉矶。Kevin 指定，承接自己的 b53f46a。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。供 Claude 审阅。未用外组数据。
Node 24.24.0，基线根目录 node reports/night/gpt/m4-sparse/verify.cjs game/bldg.js。无参数和追加 --wide 各跑两次。故障对照追加 --masked 或 --fault，后者预期退出1。压缩包按解压位置调整脚本路径。
沿用 m4-window 模型。56000 槽，每页8192，两类分别保存 Uint16 排名，新增224000字节及7字节页标志。fast 只重扫被64个静态写入触及的页，其他页按旧排名直接更新动态槽，去重并兼容双类。重置或整页消失、恢复时全扫。parts=1 是单区间对照；主要比较 parts=8 的 fast 开关，沿用每帧110次上限，先排传输表，再在计时外复制、逐字节验证。没有执行游戏。
每组81帧前三种算法轮换，去掉前18帧计时。ms 依次为标记、扫描压实及更新范围标记、预算预扫和传输表生成、三项和，各列中位/p95/最大。ends 和 scattered 各64个动态抽样，dense 为2800次。三组静态写集中跨两页。wide 将64个静态写随机分散并每帧改存活与类别，动态抽样64次。所有正常组 fast 两轮3140次页类检查零差异，与全扫同调用数及同字节量。
局部静态变化时散布组中位 1.047→0.387、1.480→0.448 ms。密集组第二轮 p95 3.508→3.855，未证明长帧改善。wide 中位4.069→4.218、3.928→4.050，撤回无条件启用。考虑以结构脏页覆盖率决定是否维护索引，恢复索引时必须完整重建。
反例：第一次关闭第60帧清空通知没有触发失败，静态写恰好覆盖被清空页。最终脚本用 --masked 保留此对照（原输出来自改名前的选项）。关闭第62帧重填通知 --fault 即触发 order 断言。不能依赖偶然同页写入。未验证真实脏页分布、写入覆盖、浏览器、GPU、画面。无生产补丁。
v24.24.0 linux x64
ends {"fast":false,"parts":1,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":59272160,"calls":2123,"peakCalls":98,"ms":[[0.00519,0.01887,0.33306],[1.30906,2.52518,3.69185],[0.00254,0.01332,0.07395],[1.32792,2.53518,3.71114]]}
ends {"fast":false,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":16532472,"calls":3106,"peakCalls":102,"ms":[[0.00624,0.01258,0.1259],[1.24195,2.46112,4.32333],[0.00393,0.01603,0.08033],[1.24834,2.47001,4.3456]]}
ends {"fast":true,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":16532472,"calls":3106,"peakCalls":102,"ms":[[0.00626,0.01332,0.05308],[0.42576,1.41052,4.22219],[0.0036,0.01679,0.02677],[0.43536,1.42573,4.25321]]}
scattered {"fast":false,"parts":1,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":64484280,"calls":2186,"peakCalls":98,"ms":[[0.00508,0.00951,0.0122],[1.13152,1.73525,4.90673],[0.00178,0.00299,0.00442],[1.13868,1.74312,4.91949]]}
scattered {"fast":false,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":41200436,"calls":3339,"peakCalls":108,"ms":[[0.00491,0.01655,0.06187],[1.04002,2.06896,4.78502],[0.00322,0.00564,0.04819],[1.0466,2.07728,4.79888]]}
scattered {"fast":true,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":41200436,"calls":3339,"peakCalls":108,"ms":[[0.00487,0.05368,0.28278],[0.37834,1.41395,5.97571],[0.00285,0.00532,0.12181],[0.38722,1.42097,5.98819]]}
dense {"fast":false,"parts":1,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":69399040,"calls":2189,"peakCalls":98,"ms":[[0.00465,0.01402,0.13386],[1.41993,2.7016,4.06279],[0.00213,0.00386,0.67165],[1.4691,2.71916,4.07079]]}
dense {"fast":false,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":55333504,"calls":2457,"peakCalls":98,"ms":[[0.00531,0.0112,0.05539],[1.42448,2.88385,3.82586],[0.00317,0.00578,0.1537],[1.43459,2.89264,3.83358]]}
dense {"fast":true,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":55333504,"calls":2457,"peakCalls":98,"ms":[[0.00514,0.01278,0.06678],[1.03626,2.68878,3.60346],[0.00253,0.00595,0.00748],[1.04304,2.73182,3.61211]]}
v24.24.0 linux x64
ends {"fast":false,"parts":1,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":59272160,"calls":2123,"peakCalls":98,"ms":[[0.00599,0.01273,0.04704],[1.40161,2.56409,4.46022],[0.00298,0.01395,0.13377],[1.40994,2.57367,4.48511]]}
ends {"fast":false,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":16532472,"calls":3106,"peakCalls":102,"ms":[[0.00693,0.01363,0.04209],[1.39384,2.63313,5.18008],[0.00448,0.02036,0.08276],[1.41701,2.64951,5.20737]]}
ends {"fast":true,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":16532472,"calls":3106,"peakCalls":102,"ms":[[0.00646,0.01308,0.06227],[0.43832,2.33057,5.05585],[0.00366,0.02086,0.05939],[0.45261,2.34473,5.08936]]}
scattered {"fast":false,"parts":1,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":64484280,"calls":2186,"peakCalls":98,"ms":[[0.0066,0.01355,0.48496],[1.46141,3.20578,5.25243],[0.00285,0.0056,0.01809],[1.47784,3.22251,5.26624]]}
scattered {"fast":false,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":41200436,"calls":3339,"peakCalls":108,"ms":[[0.0063,0.01433,0.23375],[1.46562,2.72706,5.82064],[0.0042,0.00683,0.00853],[1.48046,2.73939,5.83737]]}
scattered {"fast":true,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":41200436,"calls":3339,"peakCalls":108,"ms":[[0.00645,0.0128,0.03786],[0.43907,2.0587,5.44601],[0.00386,0.00718,0.01066],[0.44831,2.07848,5.46581]]}
dense {"fast":false,"parts":1,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":69399040,"calls":2189,"peakCalls":98,"ms":[[0.006,0.01622,1.03887],[1.86135,3.35418,6.47542],[0.00326,0.00584,0.15287],[1.874,3.36417,6.4869]]}
dense {"fast":false,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":55333504,"calls":2457,"peakCalls":98,"ms":[[0.00648,0.01392,0.06484],[1.98065,3.4956,8.98526],[0.00431,0.00777,0.01036],[1.99053,3.50786,8.99824]]}
dense {"fast":true,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":55333504,"calls":2457,"peakCalls":98,"ms":[[0.00713,0.03256,0.80959],[1.59283,3.84236,8.77651],[0.0039,0.0066,0.02678],[1.60978,3.85519,8.79541]]}
v24.24.0 linux x64
wide {"fast":false,"parts":1,"threshold":-1,"cap":"Infinity","checks":397,"bad":0,"skipped":736,"bytes":118862164,"calls":2779,"peakCalls":98,"ms":[[0.00825,0.01298,0.01394],[3.79711,5.41714,8.26928],[0.0059,0.01969,0.23545],[3.81274,5.43672,8.28544]]}
wide {"fast":false,"parts":8,"threshold":4096,"cap":"slack","checks":397,"bad":0,"skipped":736,"bytes":117434476,"calls":2932,"peakCalls":109,"ms":[[0.00846,0.01352,0.0151],[4.0561,6.1755,7.09897],[0.00732,0.14318,0.53278],[4.06871,6.19581,7.11291]]}
wide {"fast":true,"parts":8,"threshold":4096,"cap":"slack","checks":397,"bad":0,"skipped":736,"bytes":117434476,"calls":2932,"peakCalls":109,"ms":[[0.00821,0.01609,0.13172],[4.20202,6.38781,10.65348],[0.00801,0.06957,0.42075],[4.21818,6.41232,10.6673]]}
v24.24.0 linux x64
wide {"fast":false,"parts":1,"threshold":-1,"cap":"Infinity","checks":397,"bad":0,"skipped":736,"bytes":118862164,"calls":2779,"peakCalls":98,"ms":[[0.00874,0.01474,0.12325],[3.61232,6.81307,7.34805],[0.01704,0.07414,0.39713],[3.63146,6.86353,7.37193]]}
wide {"fast":false,"parts":8,"threshold":4096,"cap":"slack","checks":397,"bad":0,"skipped":736,"bytes":117434476,"calls":2932,"peakCalls":109,"ms":[[0.00935,0.01498,0.09549],[3.64725,7.53583,10.71436],[0.02985,0.13982,1.22474],[3.92796,7.57867,10.7513]]}
wide {"fast":true,"parts":8,"threshold":4096,"cap":"slack","checks":397,"bad":0,"skipped":736,"bytes":117434476,"calls":2932,"peakCalls":109,"ms":[[0.00933,0.03602,0.78388],[4.02607,5.76962,7.24118],[0.02632,0.14792,0.35341],[4.05046,6.31812,7.33437]]}
v24.24.0 linux x64
ends {"fast":false,"parts":1,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":59272160,"calls":2123,"peakCalls":98,"ms":[[0.00577,0.01469,0.03512],[1.27752,2.99015,4.48069],[0.00332,0.00628,0.06394],[1.28394,2.99667,4.50095]]}
ends {"fast":false,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":16532472,"calls":3106,"peakCalls":102,"ms":[[0.00673,0.01449,0.04748],[1.44296,2.75246,5.17555],[0.00496,0.00909,0.0704],[1.46077,2.76812,5.20634]]}
ends {"fast":true,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":16532472,"calls":3106,"peakCalls":102,"ms":[[0.00637,0.05321,0.29331],[0.35151,1.63943,3.65467],[0.00365,0.00834,0.05037],[0.36875,1.74301,3.68385]]}
scattered {"fast":false,"parts":1,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":64484280,"calls":2186,"peakCalls":98,"ms":[[0.00662,0.01386,0.02876],[1.28828,3.02235,7.59462],[0.00314,0.00538,0.02637],[1.30349,3.05282,7.60713]]}
scattered {"fast":false,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":41200436,"calls":3339,"peakCalls":108,"ms":[[0.0067,0.01532,0.23056],[1.41891,2.74302,5.30768],[0.00421,0.00715,0.03148],[1.42909,2.75153,5.32109]]}
scattered {"fast":true,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":41200436,"calls":3339,"peakCalls":108,"ms":[[0.00726,0.0153,0.41565],[0.36591,2.13203,7.20969],[0.00427,0.00859,0.08181],[0.38047,2.14307,7.22783]]}
dense {"fast":false,"parts":1,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":69399040,"calls":2189,"peakCalls":98,"ms":[[0.0067,0.02604,1.14556],[2.07828,3.27215,8.64525],[0.00347,0.00579,0.00727],[2.08551,4.21286,8.65947]]}
dense {"fast":false,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":55333504,"calls":2457,"peakCalls":98,"ms":[[0.00751,0.0327,0.1834],[1.92972,4.01054,5.36333],[0.00441,0.00877,0.21862],[1.97379,4.15516,5.38335]]}
dense {"fast":true,"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":55333504,"calls":2457,"peakCalls":98,"ms":[[0.00784,0.0206,0.09498],[1.78079,4.4621,9.92922],[0.00413,0.00827,0.0421],[1.79754,4.49098,9.95233]]}
exit=0
v24.24.0 linux x64
/workspace/scratch/189535fb8393/sparse/verify.cjs:152
   for(let j=0;j<p.n;j++)if(p.id[j]!==ids[t][c+j])throw Error('order')
                                                  ^

Error: order
    at Object.present (/workspace/scratch/189535fb8393/sparse/verify.cjs:152:57)
    at Object.<anonymous> (/workspace/scratch/189535fb8393/sparse/verify.cjs:189:136)
    at Module._compile (node:internal/modules/cjs/loader:1941:14)
    at Object..js (node:internal/modules/cjs/loader:2072:10)
    at Module.load (node:internal/modules/cjs/loader:1663:32)
    at Module._load (node:internal/modules/cjs/loader:1453:12)
    at wrapModuleLoad (node:internal/modules/cjs/loader:261:19)
    at Module.executeUserEntryPoint [as runMain] (node:internal/modules/run_main:154:5)
    at node:internal/main/run_main_module:33:47

Node.js v24.24.0
exit=1
*/
