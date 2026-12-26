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
function model(size,parts,threshold=-1,cap=Infinity,policy){
 const half=process.argv.includes('--half'),offset=half?0:N,ties=new Uint8Array(7)
 let valid=false
 const L=[],np=Math.ceil(N/size),dirty=new Uint8Array(np)
 const rank=policy!=='full'?new Uint16Array(process.argv.includes('--half')?N:2*N):null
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
  if(half)for(let k=0;k<np;k++)if(ties[k])dirty[k]=1
  let coverage=0
  for(let i=0;i<np;i++)coverage+=dirty[i]
  const fast=policy==='always'||(policy!=='full'&&coverage<=4)
  if(fast&&!valid){
   if(policy==='inverse'){
    for(let k=0;k<np;k++)if(!dirty[k]){
     const a=L[k],b=L[k+np]
     for(let j=0;j<a.n;j++)rank[a.id[j]]=j
     for(let j=0;j<b.n;j++)rank[offset+b.id[j]]=j
    }
   }else if(policy!=='stale')dirty.fill(1)
  }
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
    if(half&&!(v<.5||v>.5))ties[k]=1
    if(!(v<.5)){if(fast)rank[i]=a.n;put(a,i,a.n++)}
    if(!(v>.5)){if(fast)rank[offset+i]=b.n;put(b,i,b.n++)}
   }
  }
  if(fast)for(let j=0;j<dyn.length;j++){
   const i=dyn[j],k=Math.floor(i/size)
   if(dirty[k]||!flags[i]||D[i*4]<=0)continue
   const v=B[i*4+3]
   if(!(v<.5))put(L[k],i,rank[i])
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
 const stats={policy,parts,threshold,cap:String(cap),checks:0,bad:0,skipped:0,bytes:0,calls:0,peakCalls:0}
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
for(const mode of ['flip','burst']){
 seed=747
 const models=['full','always','rebuild',fault?'stale':'inverse'].map(p=>model(8192,8,4096,'slack',p))
 const phase=[]
 for(const a of S)for(let j=0;j<a.length;j++)a[j]=rand()*4294967296
 for(let f=0;f<120;f++){
  if(f===0||f===41)for(let i=0;i<N;i++){D[4*i]=rand()<.25?0:1;B[4*i+3]=rand()<.5?1:0}
  if(f===40)D.fill(0)
  if(f===60)for(let i=8192;i<16384;i++)D[4*i]=0
  if(f===62)for(let i=8192;i<16384;i++){D[4*i]=1;B[4*i+3]=.5}
  const wide=mode==='flip'?f%2===0:f%10<4
  phase.push(wide?'wide':(mode==='flip'||f%10===4)?'return':'local')
  const m=2800
  for(let j=0;j<m;j++){
   const i=dyn[j]=mode==='ends'?8192*(j%6)+(j%12<6?j:8191-j):Math.floor(rand()*N)
   S[4][i*4+3]++;S[5][i*4+1]++;S[6][i]++
  }
  dyn.fill(dyn[0],m)
  for(let j=0;j<64;j++){
   const i=edit[j]=wide?Math.floor(rand()*N):8192*(f%6+1)-32+j
   S[0][4*i]++
   if(wide||f%7===0){D[4*i]=rand()<.25?0:1;B[4*i+3]=rand()<.5?1:0}
  }
  const cnt=reference()
  for(let j=0;j<4;j++){
   const m=models[(j+Math.floor(f/2)+f)%4]
   m.step([0,40,41,60,62].includes(f));m.present(f,cnt,f===0||f===119)
  }
 }
 for(const {stats,timings} of models){
  for(const key of ['checks','calls','bytes','peakCalls'])assert.equal(stats[key],models[0].stats[key])
  assert.equal(stats.bad,0)
  for(const category of ['all','wide','return','local']){
   const a=timings[3].filter((v,i)=>i>=20&&(category==='all'||phase[i]===category)).sort((a,b)=>a-b)
   if(a.length)stats[category]=[a.length,...[.5,.95,1].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(4))]
  }
  console.log(mode,JSON.stringify(stats))
 }
}
/*
proposal.md
# M4/M7 切回局部更新的索引恢复与内存
洛杉矶 2026-12-26，Kevin 指定。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，续自己的 de9c74f。未引用其他组数据。供 Claude 评审。
Node 24.24.0 从基线根目录 node reports/night/gpt/m4-switch/verify.cjs game/bldg.js。解压调整脚本路径。另加 --half 测单索引，--fault 故意不恢复索引，预期 order 断言失败。run1/run2 是引入单索引选项之前的双索引对照，final/half/fault 来自最终脚本。
沿用 m4-sparse 合成模型，56000槽，8192一页，2800次动态写，64次结构写。flip 每帧交替散布和集中，burst 每10帧4散6集中。full 逐帧扫描，always 每帧维护索引，另两组在结构脏页不超过4页时启用索引。rebuild 切回时重扫全部，inverse 用上次已压实的两类槽号列表反建未变页排名，仅重扫有结构变化的页。前提是槽号、活跃数、结构变更通知均完整。
每模式120帧，前20帧不计时。各数组为样本量、中位、p95、最大毫秒，return 为预定散转集帧，含清场等干预，非逐次判定切换计数。计时含标记、压实和传输计划，不含镜像拷贝与校验。双索引三轮 flip 的 return 中位从1.421/1.883/1.944到0.774/1.012/1.013。整体 p95 方向不稳，暂不依据该阈值上线。未重建的故障组顺序错误，撤回。
--half 仅保留每物理槽一个 Uint16 排名，双重归类的页下次强制重扫以免排名冲突。排名数组224000→112000字节，另有7字节双类页标志，不代表整机内存。最终版两种布局各4策略×2模式×582次页检查，零差异，调用与字节量一致。双类页持续存在会减少可跳过页数。未跑真实场景、GPU、实际帧率或真机脏页分布。下一步测双类比例改变时的退化；无生产补丁。
run1.txt
v24.24.0 linux x64
flip {"policy":"full","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,1.7706,3.3277,3.7902],"wide":[50,2.8993,3.7221,3.7902],"return":[50,1.3296,1.7363,3.213]}
flip {"policy":"always","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,1.6415,3.7166,4.9372],"wide":[50,3.1059,3.882,3.8983],"return":[50,0.8067,1.1596,4.9372]}
flip {"policy":"rebuild","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,1.7924,3.3826,8.0276],"wide":[50,2.9537,3.5304,8.0276],"return":[50,1.4212,1.7501,3.3623]}
flip {"policy":"inverse","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,1.4433,3.4134,4.8954],"wide":[50,2.9464,3.4655,4.8954],"return":[50,0.7736,1.2693,3.4158]}
burst {"policy":"full","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,1.4811,3.2278,3.4653],"wide":[40,2.8364,3.4114,3.4653],"return":[10,1.3482,2.045,2.045],"local":[50,1.2987,1.8189,2.4508]}
burst {"policy":"always","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,0.8807,3.4796,6.1577],"wide":[40,3.0767,3.782,6.1577],"return":[10,0.8009,1.5064,1.5064],"local":[50,0.7525,1.02,1.3745]}
burst {"policy":"rebuild","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,1.0646,3.3125,4.4869],"wide":[40,2.8949,3.6023,4.4869],"return":[10,1.3801,2.4547,2.4547],"local":[50,0.7565,1.0411,1.0763]}
burst {"policy":"inverse","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,0.8631,3.1976,3.66],"wide":[40,2.867,3.2535,3.66],"return":[10,0.7558,1.4591,1.4591],"local":[50,0.7554,1.0656,1.1463]}
run2.txt
v24.24.0 linux x64
flip {"policy":"full","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,3.219,6.0155,37.0713],"wide":[50,4.5362,7.551,37.0713],"return":[50,1.8474,4.1419,5.8016]}
flip {"policy":"always","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,2.7579,6.4585,9.6913],"wide":[50,4.4372,7.242,9.6913],"return":[50,1.0774,3.0974,3.6084]}
flip {"policy":"rebuild","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,2.9282,6.4325,7.5498],"wide":[50,4.2097,6.7599,7.5498],"return":[50,1.8829,3.6975,4.618]}
flip {"policy":"inverse","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,2.7226,6.4023,10.5939],"wide":[50,4.1461,7.5257,10.5939],"return":[50,1.0115,3.5766,3.7046]}
burst {"policy":"full","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,3.1647,5.4432,12.7876],"wide":[40,3.9557,5.6203,12.7876],"return":[10,1.7938,3.4833,3.4833],"local":[50,2.0155,3.9084,5.2044]}
burst {"policy":"always","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,1.6803,6.5064,8.2131],"wide":[40,4.3597,6.9598,8.2131],"return":[10,0.91,2.6149,2.6149],"local":[50,1.0971,2.9898,3.3953]}
burst {"policy":"rebuild","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,2.1946,5.9341,13.9963],"wide":[40,4.1731,6.1372,13.9963],"return":[10,1.6174,3.8673,3.8673],"local":[50,1.2295,3.0214,4.1193]}
burst {"policy":"inverse","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,1.7898,6.1332,12.3198],"wide":[40,4.0311,6.6113,12.3198],"return":[10,0.8781,2.3833,2.3833],"local":[50,1.0648,2.8259,4.3689]}
final.txt
v24.24.0 linux x64
flip {"policy":"full","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,2.6943,5.6767,8.5465],"wide":[50,3.9769,6.6381,8.5465],"return":[50,1.7948,4.2245,4.8442]}
flip {"policy":"always","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,2.7043,5.3404,11.1831],"wide":[50,4.0372,6.6786,11.1831],"return":[50,1.0873,2.8487,3.5141]}
flip {"policy":"rebuild","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,2.9787,5.1786,7.7368],"wide":[50,3.7466,5.5673,7.7368],"return":[50,1.9436,3.6256,5.2248]}
flip {"policy":"inverse","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,2.2412,5.0814,8.5886],"wide":[50,3.756,6.5659,8.5886],"return":[50,1.0131,2.2373,3.338]}
burst {"policy":"full","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,2.2839,5.2722,8.0438],"wide":[40,3.6745,5.5274,6.5312],"return":[10,1.586,6.8987,6.8987],"local":[50,1.705,2.87,8.0438]}
burst {"policy":"always","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,1.5385,4.8359,5.9434],"wide":[40,4.0508,5.1993,5.9434],"return":[10,1.1306,5.3844,5.3844],"local":[50,1.0334,2.305,3.6815]}
burst {"policy":"rebuild","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,1.9474,4.6294,6.7114],"wide":[40,3.8202,5.0352,5.3092],"return":[10,1.9539,6.7114,6.7114],"local":[50,1.096,2.2529,3.3765]}
burst {"policy":"inverse","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,1.5774,4.7538,6.5588],"wide":[40,3.6569,4.9182,6.5588],"return":[10,0.9565,1.9051,1.9051],"local":[50,1.0876,2.0856,2.499]}
half.txt
v24.24.0 linux x64
flip {"policy":"full","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,2.4947,4.7083,6.9958],"wide":[50,3.1397,5.0403,6.9958],"return":[50,1.4367,2.602,3.3126]}
flip {"policy":"always","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,2.2639,4.324,11.2968],"wide":[50,3.1627,6.457,11.2968],"return":[50,0.8995,1.8007,5.1138]}
flip {"policy":"rebuild","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,2.4831,3.7378,7.1103],"wide":[50,3.1319,6.2791,7.1103],"return":[50,1.5465,3.4652,5.0114]}
flip {"policy":"inverse","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1098,"bytes":175164028,"calls":4482,"peakCalls":98,"all":[100,2.406,5.6807,7.7804],"wide":[50,3.0844,6.226,7.7804],"return":[50,0.8928,2.406,4.4508]}
burst {"policy":"full","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,1.5798,3.5939,3.9353],"wide":[40,3.0825,3.8522,3.9353],"return":[10,1.396,2.1878,2.1878],"local":[50,1.4002,1.7845,2.4411]}
burst {"policy":"always","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,1.0393,3.5514,8.7188],"wide":[40,3.0952,4.8873,8.7188],"return":[10,0.8191,1.7482,1.7482],"local":[50,0.8844,1.2929,1.5324]}
burst {"policy":"rebuild","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,1.3685,3.3289,5.07],"wide":[40,2.9346,3.4062,5.07],"return":[10,1.5181,2.1986,2.1986],"local":[50,0.8808,1.2234,2.143]}
burst {"policy":"inverse","parts":8,"threshold":4096,"cap":"slack","checks":582,"bad":0,"skipped":1097,"bytes":142593608,"calls":4130,"peakCalls":98,"all":[100,0.9865,3.4343,4.1014],"wide":[40,3.0535,3.4879,4.1014],"return":[10,0.9293,1.5014,1.5014],"local":[50,0.8317,1.1653,1.3953]}
fault.txt
v24.24.0 linux x64
/workspace/scratch/189535fb8393/switch/verify.cjs:169
   for(let j=0;j<p.n;j++)if(p.id[j]!==ids[t][c+j])throw Error('order')
                                                  ^

Error: order
    at Object.present (/workspace/scratch/189535fb8393/switch/verify.cjs:169:57)
    at Object.<anonymous> (/workspace/scratch/189535fb8393/switch/verify.cjs:210:42)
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
