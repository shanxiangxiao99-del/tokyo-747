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
function model(size,parts,threshold=-1,cap=Infinity,policy){
 const half=policy!=='double',offset=half?0:N,ties=new Uint8Array(7)
 let valid=false
 const L=[],np=Math.ceil(N/size),dirty=new Uint8Array(np)
 const rank=policy!=='full'?new Uint16Array(half?N:2*N):null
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
  if(policy==='rescan')for(let k=0;k<np;k++)if(ties[k])dirty[k]=1
  let coverage=0
  for(let i=0;i<np;i++)coverage+=dirty[i]
  const fast=policy==='always'||(policy!=='full'&&coverage<=4)
  if(fast&&!valid){
   if(policy!=='stale'){
    for(let k=0;k<np;k++)if(!dirty[k]){
     const a=L[k],b=L[k+np]
     for(let j=0;j<a.n;j++)rank[a.id[j]]=j
     for(let j=0;j<b.n;j++)rank[offset+b.id[j]]=j
    }
   }else if(policy!=='stale')dirty.fill(1)
  }
  if(fast)stats.fastFrames++
  valid=fast
  flags.fill(0)
  for(let i=0;i<dyn.length;i++)flags[dyn[i]]=1
  for(let i=0;i<edit.length;i++)flags[edit[i]]=2
  const t1=performance.now()
  copies=motion=draw=spanBytes=0,tight=0
  for(const p of L){p.old=p.n;p.staticHi=p.dynamicHi=0}
  for(let k=0;k<L.length/2;k++){
   const a=L[k],b=L[k+L.length/2]
   if(fast&&!dirty[k])continue
   ties[k]=0; a.n=b.n=0
   for(let i=a.lo;i<a.hi;i++){
    if(D[i*4]<=0)continue
    const v=B[i*4+3]
    if(policy==='rescan'&&!(v<.5||v>.5))ties[k]=1
    if(!(v<.5)){if(fast)rank[i]=a.n;put(a,i,a.n++)}
    if(!(v>.5)){if(fast)rank[offset+i]=b.n;put(b,i,b.n++)}
   }
  }
  if(fast)for(let j=0;j<dyn.length;j++){
   const i=dyn[j],k=Math.floor(i/size)
   if(dirty[k]||!flags[i]||D[i*4]<=0)continue
   const v=B[i*4+3]
   if(!(v<.5)){
    let r=rank[i]
    if(policy==='search'&&!(v>.5)){
     const p=L[k]
     let lo=0,hi=p.n
     while(lo<hi){const mid=(lo+hi)>>>1;if(p.id[mid]<i)lo=mid+1;else hi=mid}
     if(lo===p.n||p.id[lo]!==i)throw Error('missing')
     r=lo;stats.searches++
    }
    put(L[k],i,r)
   }
   if(!(v>.5))put(L[k+np],i,rank[offset+i])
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
 const stats={policy,searches:0,fastFrames:0,parts,threshold,cap:String(cap),checks:0,bad:0,skipped:0,bytes:0,calls:0,peakCalls:0}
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
const fault=process.argv.includes('--fault')
for(const mode of ['none','oneEach','onePage','all']){
 seed=747
 const models=['double','rescan',fault?'unsafe':'search'].map(p=>model(8192,8,4096,'slack',p))
 const phase=[]
 for(const a of S)for(let j=0;j<a.length;j++)a[j]=rand()*4294967296
 for(let f=0;f<72;f++){
  if(f===0||f===41)for(let i=0;i<N;i++){D[4*i]=rand()<.25?0:1;B[4*i+3]=rand()<.5?1:0}
  if(f===40)D.fill(0)
  if(f===60)for(let i=8192;i<16384;i++)D[4*i]=0
  if(f===62)for(let i=8192;i<16384;i++){D[4*i]=1;B[4*i+3]=1}
  if([0,41,62].includes(f)&&mode!=='none')for(let i=0;i<N;i++){
   if(mode==='all'||(mode==='oneEach'?i%8192===999:i<8192)){D[4*i]=1;B[4*i+3]=.5}
  }
  const wide=mode==='flip'?f%2===0:f%10<4
  phase.push(wide?'wide':(mode==='flip'||f%10===4)?'return':'local')
  const m=2800
  for(let j=0;j<m;j++){
   const i=dyn[j]=j<7?8192*j+999:Math.floor(rand()*N)
   S[4][i*4+3]++;S[5][i*4+1]++;S[6][i]++
  }
  dyn.fill(dyn[0],m)
  for(let j=0;j<64;j++){
   const i=edit[j]=wide?Math.floor(rand()*N):8192*(f%6+1)-32+j
   S[0][4*i]++
   if((wide||f%7===0)&&B[4*i+3]!==.5){D[4*i]=rand()<.25?0:1;B[4*i+3]=rand()<.5?1:0}
  }
  const cnt=reference()
  for(let j=0;j<3;j++){
   const m=models[(j+f)%3]
   m.step([0,40,41,60,62].includes(f));m.present(f,cnt,f===0||f===71)
  }
 }
 for(const {stats,timings} of models){
  for(const key of ['checks','calls','bytes','peakCalls'])assert.equal(stats[key],models[0].stats[key])
  assert.equal(stats.bad,0)
  for(const category of ['all','local']){
   const a=timings[3].filter((v,i)=>i>=20&&(category==='all'||phase[i]===category)).sort((a,b)=>a-b)
   if(a.length)stats[category]=[a.length,...[.5,.95,1].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(4))]
  }
  console.log(mode,JSON.stringify(stats))
 }
}
// Single-line City.add calls, count only simple numeric style arguments.
const fixed=[],unresolved=[]
for(const [i,line] of city.split('\n').entries()){
 const start=line.indexOf('City.add(')
 if(start<0)continue
 let dep=0,field='',args=[]
 for(const c of line.slice(start+9)){
  if(!dep&&c===')'){args.push(field.trim());break}
  if(!dep&&c===','){args.push(field.trim());field='';continue}
  if('([{'.includes(c))dep++
  if(')]}'.includes(c))dep--
  field+=c
 }
 const st=args[7]
 if(st&&/^\d+(?:\.\d+)?$/.test(st))fixed.push([i+1,+st])
 else unresolved.push([i+1,st||'multiline'])
}
console.log(JSON.stringify({fixed,unresolved,literalTies:fixed.filter(([i,s])=>pack([0,0,1,1,1,0,0,s,0])===.5)}))
/*
proposal.md
# M4/M7 单索引的双类别边界
洛杉矶 2026-12-26。Kevin 指定，续自己的 4c91277。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。独立对照，供 Claude 评审。
Node 24.24.0 在基线根目录 node reports/night/gpt/m4-ties/verify.cjs game/bldg.js game/city.js。解压调整脚本路径。追加 --fault 预期失败。run1/run2 后加入静态调用检查得到 final。错误对照在加静态检查前运行。
提取 city.js inst 的真实排序与 Float32 打包，核对 bldg.js 的分类表达式。st 在0.5两侧很近时可舍入为0.5，两类都保留。只扫描 city.js 直接 City.add 调用，18 个可解析数字常量无一命中，7 个表达式或跨行调用未决，其他文件与真实地图未查。没有证明玩家场景会遇到。
继承上轮56000槽、8192分页、七属性与延迟传输镜像。每组72帧，广域4帧与集中6帧交替，2800次动态写含每页一个指定槽。none、oneEach、onePage、all 为无双类、每页指定一件、第一页、全体的初始压力条件，期间清场与重填。double 两份排名，rescan 单排名遇双类下帧重扫该页，search 单排名保留后写类位置，另一类在已有有序槽号表二分定位。故障组直接共用同一排名触发 order 失败。
正常组每轮每方案1421次页检查，七数组零差异，累计调用和字节一致。all/local 字段是去前20帧后的全体与局部阶段样本数、中位、p95、最大毫秒，含压实和传输计划，不含驱动和镜像复制。每页一件时旧单排名局部路径0帧，二分方案42帧。三轮 local 中位 1.731→0.913、1.710→0.835、2.238→0.911。相对双排名少112000字节排名存储，无稳定全局长帧结论。仅合成边界候选，未改游戏。下一步先查剩余样式来源，不按合成频率推断收益。
run1.txt
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
none {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78144884,"calls":2541,"peakCalls":110,"all":[52,1.5883,3.8184,5.0619],"local":[25,0.9574,2.5391,3.3562]}
none {"policy":"rescan","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78144884,"calls":2541,"peakCalls":110,"all":[52,1.3606,4.4588,7.8573],"local":[25,0.9897,1.7639,1.9615]}
none {"policy":"search","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78144884,"calls":2541,"peakCalls":110,"all":[52,1.077,3.9704,4.4651],"local":[25,0.8766,1.6629,1.9881]}
oneEach {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78159668,"calls":2547,"peakCalls":110,"all":[52,1.1241,4.6216,10.2435],"local":[25,0.9115,1.1741,4.3672]}
oneEach {"policy":"rescan","searches":0,"fastFrames":0,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78159668,"calls":2547,"peakCalls":110,"all":[52,2.0444,3.8145,4.6225],"local":[25,1.7313,2.2962,3.8145]}
oneEach {"policy":"search","searches":210,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78159668,"calls":2547,"peakCalls":110,"all":[52,1.228,4.6049,6.0976],"local":[25,0.9133,1.3931,1.5852]}
onePage {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":356,"bad":0,"skipped":649,"bytes":94011020,"calls":2653,"peakCalls":110,"all":[52,1.2466,3.6295,5.7018],"local":[25,1.0176,1.7722,2.5282]}
onePage {"policy":"rescan","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":356,"bad":0,"skipped":649,"bytes":94011020,"calls":2653,"peakCalls":110,"all":[52,1.3122,3.8407,4.5151],"local":[25,1.0868,1.6699,2.1552]}
onePage {"policy":"search","searches":13800,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":356,"bad":0,"skipped":649,"bytes":94011020,"calls":2653,"peakCalls":110,"all":[52,1.2459,3.7158,5.6234],"local":[25,0.9369,1.6963,2.5609]}
all {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":351,"bad":0,"skipped":639,"bytes":186870508,"calls":3141,"peakCalls":110,"all":[52,1.6267,3.3152,8.3526],"local":[25,1.5301,2.8441,4.0176]}
all {"policy":"rescan","searches":0,"fastFrames":0,"parts":8,"threshold":4096,"cap":"slack","checks":351,"bad":0,"skipped":639,"bytes":186870508,"calls":3141,"peakCalls":110,"all":[52,1.8823,3.2431,10.8561],"local":[25,1.8103,2.6452,3.6953]}
all {"policy":"search","searches":81584,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":351,"bad":0,"skipped":639,"bytes":186870508,"calls":3141,"peakCalls":110,"all":[52,1.6629,4.6588,7.1772],"local":[25,1.518,2.0056,2.2897]}
run2.txt
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
none {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78144884,"calls":2541,"peakCalls":110,"all":[52,1.1812,5.1678,5.3375],"local":[25,0.8999,1.6801,2.2307]}
none {"policy":"rescan","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78144884,"calls":2541,"peakCalls":110,"all":[52,1.2068,4.7294,5.6914],"local":[25,0.9307,1.6312,1.6859]}
none {"policy":"search","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78144884,"calls":2541,"peakCalls":110,"all":[52,1.1511,4.7805,6.7308],"local":[25,1.0167,1.9858,2.0306]}
oneEach {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78159668,"calls":2547,"peakCalls":110,"all":[52,1.5553,4.6547,5.4673],"local":[25,1.0178,1.8705,2.0467]}
oneEach {"policy":"rescan","searches":0,"fastFrames":0,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78159668,"calls":2547,"peakCalls":110,"all":[52,2.1717,4.7463,5.8624],"local":[25,1.7097,2.5597,2.9071]}
oneEach {"policy":"search","searches":210,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78159668,"calls":2547,"peakCalls":110,"all":[52,1.1517,4.9374,7.1753],"local":[25,0.8348,1.2483,1.8663]}
onePage {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":356,"bad":0,"skipped":649,"bytes":94011020,"calls":2653,"peakCalls":110,"all":[52,1.378,3.7691,6.5753],"local":[25,0.9569,1.8851,3.0891]}
onePage {"policy":"rescan","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":356,"bad":0,"skipped":649,"bytes":94011020,"calls":2653,"peakCalls":110,"all":[52,1.4862,4.1103,6.1927],"local":[25,1.1083,1.7701,2.3928]}
onePage {"policy":"search","searches":13800,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":356,"bad":0,"skipped":649,"bytes":94011020,"calls":2653,"peakCalls":110,"all":[52,1.3273,4.2009,4.9341],"local":[25,1.0751,1.6307,1.8406]}
all {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":351,"bad":0,"skipped":639,"bytes":186870508,"calls":3141,"peakCalls":110,"all":[52,1.7881,4.6147,7.056],"local":[25,1.7881,3.1789,4.6147]}
all {"policy":"rescan","searches":0,"fastFrames":0,"parts":8,"threshold":4096,"cap":"slack","checks":351,"bad":0,"skipped":639,"bytes":186870508,"calls":3141,"peakCalls":110,"all":[52,2.1653,3.7457,11.0248],"local":[25,2.2407,3.5288,3.7457]}
all {"policy":"search","searches":81584,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":351,"bad":0,"skipped":639,"bytes":186870508,"calls":3141,"peakCalls":110,"all":[52,1.7143,4.0444,9.8274],"local":[25,1.5732,2.3394,2.3728]}
final.txt
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
none {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78144884,"calls":2541,"peakCalls":110,"all":[52,2.1699,5.395,6.7052],"local":[25,0.9934,2.5759,2.6654]}
none {"policy":"rescan","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78144884,"calls":2541,"peakCalls":110,"all":[52,1.5858,4.8486,8.3548],"local":[25,0.8414,2.0547,3.2238]}
none {"policy":"search","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78144884,"calls":2541,"peakCalls":110,"all":[52,1.6006,5.8352,5.8793],"local":[25,0.7994,2.9411,5.1934]}
oneEach {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78159668,"calls":2547,"peakCalls":110,"all":[52,1.9773,5.2528,6.8598],"local":[25,1.2036,2.5623,2.9863]}
oneEach {"policy":"rescan","searches":0,"fastFrames":0,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78159668,"calls":2547,"peakCalls":110,"all":[52,2.5754,5.4722,5.7594],"local":[25,2.238,4.1102,4.5465]}
oneEach {"policy":"search","searches":210,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78159668,"calls":2547,"peakCalls":110,"all":[52,1.3729,5.1452,6.434],"local":[25,0.9106,1.8915,2.4504]}
onePage {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":356,"bad":0,"skipped":649,"bytes":94011020,"calls":2653,"peakCalls":110,"all":[52,2.1917,5.5032,6.2049],"local":[25,0.9592,3.711,5.5032]}
onePage {"policy":"rescan","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":356,"bad":0,"skipped":649,"bytes":94011020,"calls":2653,"peakCalls":110,"all":[52,2.0639,5.1888,5.839],"local":[25,1.0481,3.9523,4.1166]}
onePage {"policy":"search","searches":13800,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":356,"bad":0,"skipped":649,"bytes":94011020,"calls":2653,"peakCalls":110,"all":[52,1.6245,5.0344,5.3885],"local":[25,0.9471,1.6798,4.7673]}
all {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":351,"bad":0,"skipped":639,"bytes":186870508,"calls":3141,"peakCalls":110,"all":[52,2.125,4.5078,12.6405],"local":[25,1.913,2.7942,2.9318]}
all {"policy":"rescan","searches":0,"fastFrames":0,"parts":8,"threshold":4096,"cap":"slack","checks":351,"bad":0,"skipped":639,"bytes":186870508,"calls":3141,"peakCalls":110,"all":[52,1.9445,4.713,7.8375],"local":[25,1.9115,4.193,4.4778]}
all {"policy":"search","searches":81584,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":351,"bad":0,"skipped":639,"bytes":186870508,"calls":3141,"peakCalls":110,"all":[52,1.6306,3.1155,9.7258],"local":[25,1.4412,2.7405,4.5992]}
{"fixed":[[1665,7],[1668,3],[1761,3],[1763,3],[1765,6],[1831,1],[1832,7],[1833,7],[1866,4],[1962,0],[1963,0],[1968,7],[2017,6],[2156,0],[2180,0],[2184,7],[2196,9],[2218,7]],"unresolved":[[1125,"q"],[1258,"q"],[1662,"st"],[2145,"st"],[2146,"st"],[2187,"st"],[2201,"multiline"]],"literalTies":[]}
fault.txt
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
none {"policy":"double","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78144884,"calls":2541,"peakCalls":110,"all":[52,1.3627,6.1632,7.5461],"local":[25,0.9934,1.6418,1.6559]}
none {"policy":"rescan","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78144884,"calls":2541,"peakCalls":110,"all":[52,1.4036,6.5231,6.811],"local":[25,0.936,1.7729,2.1824]}
none {"policy":"unsafe","searches":0,"fastFrames":42,"parts":8,"threshold":4096,"cap":"slack","checks":357,"bad":0,"skipped":651,"bytes":78144884,"calls":2541,"peakCalls":110,"all":[52,1.4215,6.9176,8.3999],"local":[25,1.0315,1.9301,2.1518]}
/workspace/scratch/189535fb8393/ties/verify.cjs:188
   for(let j=0;j<p.n;j++)if(p.id[j]!==ids[t][c+j])throw Error('order')
                                                  ^

Error: order
    at Object.present (/workspace/scratch/189535fb8393/ties/verify.cjs:188:57)
    at Object.<anonymous> (/workspace/scratch/189535fb8393/ties/verify.cjs:232:42)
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
