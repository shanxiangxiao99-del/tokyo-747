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
function model(size,parts,threshold=-1,cap=Infinity){
 const L=[]
 for(let t=0;t<2;t++)for(let lo=0;lo<N;lo+=size){
  const hi=Math.min(N,lo+size),A=widths.map(w=>new Uint32Array((hi-lo)*w))
  L.push({ranges:new Uint16Array(4*Math.max(1,parts)),t,lo,hi,A,shadow:A.map(a=>new Uint32Array(a.length)),id:new Int32Array(hi-lo),n:0})
 }
 let copies=0,motion=0,draw=0,spanBytes=0,tight=0
 function put(p,i){
  const j=p.n++,a=4*i,b=4*j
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
 // Two groups per page. Zero hi means clean. Negative control forgets skipped updates.
 const regions=Math.max(1,parts),stride=size/regions
 function mark(p,j,full){
  const R=p.ranges,base=Math.floor(j/stride)*4
  for(let a=base+(full?0:2);a<base+4;a+=2){
   if(!R[a+1]||R[a]>j)R[a]=j
   if(R[a+1]<=j)R[a+1]=j+1
  }
 }
 const stats={parts,threshold,cap:String(cap),checks:0,bad:0,skipped:0,bytes:0,calls:0,peakCalls:0}
 function present(f,cnt,force){
  const cursor=[0,0];let calls=0,extra=0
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
   const p=L[h],t=p.t,c=cursor[t],R=p.ranges
   cursor[t]+=p.n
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
     p.shadow[k].set(p.A[k].subarray(lo*w,hi*w),lo*w)
     calls++;stats.bytes+=(hi-lo)*w*4
    }
   }
   R.fill(0)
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
 return {step,present,stats}
}
for(const mode of ['ends','scattered','dense']){
 seed=747
 const models=[0,1,2,4].map(parts=>model(8192,parts)).concat([model(8192,8,4096),model(8192,8,16384),model(8192,8,16384,12),model(8192,8,4096,'slack')])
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
   const i=edit[j]=8192*(f%6+1)-32+j
   S[0][4*i]++
   if(f%7===0){D[4*i]=rand()<.25?0:1;B[4*i+3]=rand()<.5?1:0}
  }
  const cnt=reference()
  for(const model of models){model.step();model.present(f,cnt,f===0||f===80)}
  assert(models.at(-1).stats.peakCalls<=110)
 }
 for(const {stats} of models){
  console.log(mode,JSON.stringify(stats))
  if(stats.parts)assert.equal(stats.bad,0);else assert(stats.bad>0)
 }
}
/*
# M4/M7 分页压实后延迟传输与每帧调用预算
洛杉矶 2026-12-26。Kevin 指定，承接 night-gpt 960f29d 的单帧分页及此前未归档的跳帧实验。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，未引用其他组数据。供 Claude 审阅。
Node 24.24.0 在基线根目录运行 node reports/night/gpt/m4-window/verify.cjs game/bldg.js。解压后可换脚本路径。校验原文件 blob 与过滤条件，用合成数组独立模拟。
56000 槽，8192 一页，两类共14个页缓冲。每种模式81帧，按页每2–5帧同步一次，首尾强制。模拟中部空槽、结构修改、按源槽顺序压实、全清、单页清空、双类重填。ends 每帧64次集中在物理页两端，scattered 随机64次，dense 随机2800次。每次同步逐字节比对接收端七属性有效段和全量重排参考。每个非空页类一次检查。清空时可丢弃区间依赖增长时重写新增排名。
parts=0 故意在跳过时丢弃区间，1013/1173 次页检查错误，撤回。其余各策略均0/1173。parts=1/2/4 固定分区积累首尾变化。parts=8 在八个区内累计，静态和动态分开，每组只允许跨最大空隙拆一次，按平均每次新增复制节省的字节设阈值。cap=12 固定允许多12次调用；slack 预数必要调用，用110减去预数，按页序分配余量。只适用于此页数。首轮七组与加入 slack 后的同名输出完全相同。
相对每页每组单一区间，slack 三组总复制字节 193155480→113066412，模拟调用 6498→8902，单帧最高 98→108。与相同阈值无上限相比，随机稀疏组峰值114→108，增加67428字节。固定额度在两端集中组传输量接近翻倍，暂不采用。
局限：数组镜像复制计数，不含上传驱动、渲染或计时。110 和4096都是试验参数。无真实游戏故障结论，无生产补丁。下一步核算标记和预算预扫 CPU 耗时，以及 Three.js 首传与延迟回调。
v24.24.0 linux x64
ends {"parts":0,"threshold":-1,"cap":"Infinity","checks":391,"bad":308,"skipped":725,"bytes":37055800,"calls":1560,"peakCalls":98}
ends {"parts":1,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":59272160,"calls":2123,"peakCalls":98}
ends {"parts":2,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":53351624,"calls":2194,"peakCalls":98}
ends {"parts":4,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":16532472,"calls":3484,"peakCalls":196}
ends {"parts":8,"threshold":4096,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":16532472,"calls":3106,"peakCalls":102}
ends {"parts":8,"threshold":16384,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":16532472,"calls":3106,"peakCalls":102}
ends {"parts":8,"threshold":16384,"cap":"12","checks":391,"bad":0,"skipped":725,"bytes":32032188,"calls":2726,"peakCalls":98}
ends {"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":16532472,"calls":3106,"peakCalls":102}
scattered {"parts":0,"threshold":-1,"cap":"Infinity","checks":391,"bad":351,"skipped":725,"bytes":33109360,"calls":1632,"peakCalls":98}
scattered {"parts":1,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":64484280,"calls":2186,"peakCalls":98}
scattered {"parts":2,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":62483532,"calls":2257,"peakCalls":98}
scattered {"parts":4,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":42597920,"calls":3890,"peakCalls":196}
scattered {"parts":8,"threshold":4096,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":41133008,"calls":3345,"peakCalls":114}
scattered {"parts":8,"threshold":16384,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":48279584,"calls":2559,"peakCalls":98}
scattered {"parts":8,"threshold":16384,"cap":"12","checks":391,"bad":0,"skipped":725,"bytes":49284016,"calls":2534,"peakCalls":98}
scattered {"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":41200436,"calls":3339,"peakCalls":108}
dense {"parts":0,"threshold":-1,"cap":"Infinity","checks":391,"bad":354,"skipped":725,"bytes":50606608,"calls":1665,"peakCalls":98}
dense {"parts":1,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":69399040,"calls":2189,"peakCalls":98}
dense {"parts":2,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":67832020,"calls":2260,"peakCalls":98}
dense {"parts":4,"threshold":-1,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":55152136,"calls":3936,"peakCalls":196}
dense {"parts":8,"threshold":4096,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":55333504,"calls":2457,"peakCalls":98}
dense {"parts":8,"threshold":16384,"cap":"Infinity","checks":391,"bad":0,"skipped":725,"bytes":55333504,"calls":2457,"peakCalls":98}
dense {"parts":8,"threshold":16384,"cap":"12","checks":391,"bad":0,"skipped":725,"bytes":55720128,"calls":2449,"peakCalls":98}
dense {"parts":8,"threshold":4096,"cap":"slack","checks":391,"bad":0,"skipped":725,"bytes":55333504,"calls":2457,"peakCalls":98}
*/
