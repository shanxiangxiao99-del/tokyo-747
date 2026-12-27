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
function model(size,parts,threshold=-1,cap=Infinity,policy){
 const Id=policy==='signed'?Int32Array:policy==='unsigned'?Uint32Array:choose(N)
 const half=true,offset=half?0:N,ties=new Uint8Array(7)
 let valid=false; const prev=policy==="mixed"?new Uint8Array(N):null
 const L=[],np=Math.ceil(N/size),dirty=new Uint8Array(np)
 const rank=policy!=='full'?new Uint16Array(half?N:2*N):null
 const timings=[[],[],[],[]], queue=new Uint32Array(4*110)
 for(let t=0;t<2;t++)for(let lo=0;lo<N;lo+=size){
  const hi=Math.min(N,lo+size),A=widths.map(w=>new Uint32Array((hi-lo)*w))
  L.push({ranges:new Uint16Array(4*Math.max(1,parts)),t,lo,hi,A,shadow:A.map(a=>new Uint32Array(a.length)),id:new Id(hi-lo),n:0})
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
  if(prev){
   const classify=i=>D[4*i]<=0?0:(B[4*i+3]<.5?1:B[4*i+3]>.5?2:3)
   if(reset)for(let i=0;i<N;i++)prev[i]=classify(i)
   else for(const i of edit){
    const v=classify(i)
    if(prev[i]!==v)dirty[Math.floor(i/size)]=1
    prev[i]=v
   }
  }else if(policy!=='direct')for(const i of edit)dirty[Math.floor(i/size)]=1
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
  if(fast)for(let j=0;j<dyn.length+(policy!=='base'?edit.length:0);j++){
   const i=j<dyn.length?dyn[j]:edit[j-dyn.length],k=Math.floor(i/size)
   if(dirty[k]||!flags[i]||D[i*4]<=0)continue
   const v=B[i*4+3]
   if(!(v<.5)){
    let r=rank[i]
    if(!(v>.5)){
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
  stats.full+=copies;stats.dynamic+=motion;timings[0].push(t1-t0);timings[1].push(t2-t1)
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
 const stats={full:0,dynamic:0,policy,searches:0,fastFrames:0,parts,threshold,cap:String(cap),checks:0,bad:0,skipped:0,bytes:0,calls:0,peakCalls:0}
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
function choose(n){return n<=65536?Uint16Array:Uint32Array}
assert.equal(Uint16Array.of(65536)[0],0)
for(const n of [6000,15000,56000,65536,65537]){
 const T=choose(n),a=new T(n)
 for(let i=0;i<n;i++)a[i]=i
 for(let i=0;i<n;i++)assert.equal(a[i],i)
 console.log(n,T.name,a[n-1],2*a.byteLength+2*n)
}


edit=new Int32Array(0)
const P=new Float32Array(S[4].buffer),tm=new Float32Array(S[6].buffer)
const ST=new Uint8Array(N), TY=new Uint8Array(N), X=new Float32Array(N*3)
const targets=[8193,8194,8195]
for(let i=0;i<N;i++){D[4*i]=i%4?1:0;B[4*i+3]=[0,1,.5][i%3]}
const stage=Function('ST','TY','mid',src.slice(src.indexOf('  const stage1 ='),src.indexOf('  /* what the aircraft runs into'))+';return stage1')(ST,TY,()=>{})
const burn=Function('ST','X','F','Bd','crack','Math','n',src.split('\n').slice(2202,2208).join('\n'))
for(const kind of ['stage','hot','cold'])for(const delay of [false,true]){
 const Bd={at:{iP:{array:P}},tm:{array:tm}}, logged=[]
 const real=Function('Bd','G',src.split('\n').slice(251,255).join('\n')+';return crack')(Bd,{t:7})
 P.fill(0);tm.fill(0);dyn.fill(0)
 for(const n of targets){ST[n]=kind==='stage'?1:4;TY[n]=4;P[4*n+3]=kind==='hot'?.6:.1}
 const pair=[0,1].map(()=>model(8192,8,4096,'slack','mixed'))
 const before=reference()
 for(const a of pair){a.step(true);a.present(0,before,true);assert.equal(a.stats.bad,0)}
 const zero={x:0,y:0,z:0}
 if(kind==='stage')stage({nx:1,nz:1,ny:1,cs:[2],fh:3,su:3,el:new Map([[0,{e:targets}]])},zero,1,null,P,{...zero})
 else for(const n of targets)burn(ST,X,{fy:0},Bd,i=>{logged.push(i);real(i)},{random:()=>.75,max:Math.max},n)
 for(const n of targets)assert.equal(P[4*n+3],kind==='stage'?2:.875)
 const after=reference()
 pair.forEach((a,j)=>{
  dyn.fill(0);dyn.set(j?targets:logged);a.step(false);a.present(1,after,!delay)
  if(delay){dyn.fill(0);a.step(false);a.present(2,after,true)}
 })
 const bad=pair.map(a=>a.stats.bad)
 console.log({kind,delay,logged,bad})
 assert.equal(bad[1],0);assert.equal(bad[0]>0,kind!=='cold')
}
for(const count of [3,2800]){
 const a=model(8192,8,4096,'slack','mixed')
 dyn.fill(0);a.step(true);a.present(0,reference(),true)
 let times=[]
 for(let f=0;f<240;f++){
  const start=performance.now()
  for(let j=0;j<count;j++){const n=8193+j;P[n*4+3]=f;dyn[j]=n}
  a.step(false)
  const ms=performance.now()-start
  if(f>=40)times.push(ms)
  if(f%20===19)a.present(f,reference(),true)
 }
 assert.equal(a.stats.bad,0)
 console.log(JSON.stringify({count,times}))
 times.sort((a,b)=>a-b);console.log(count,'median/p95 ms',times[99],times[189])
}
/*
M4/M7 Astra 独立复核，供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，沿用本人 bac17be 的压实模型。基线根目录运行
node reports/night/gpt/m4-writepaths/verify.cjs game/bldg.js game/city.js
新增真实 stage1、火灾条件分支、crack 提取，合成状态和固定随机数。56000 槽每四个隐藏一个，三目标覆盖两类与等号双命中。立即与延后检查。bad 为页属性不匹配计数，依次为只登记活动和 crack、手动登记全部目标。stage1 及已热 ST4 各漏两页 iP，冷启动对照正常。六组明确登记均零差异。建议在写入点登记，无完整写入清单时回退全量。尚未接入游戏，未证明主线漏传，也未覆盖所有写入点。
附连续 3/2800 槽 CPU 写入、登记及 step 计时（含隐藏槽，固定 2800 项列表空余填隐藏槽0），预热40后200次，每20步校验，计时不含 present、参考生成或 GPU。不可外推整帧。无游戏补丁。
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
6000 Uint16Array 5999 36000
15000 Uint16Array 14999 90000
56000 Uint16Array 55999 336000
65536 Uint16Array 65535 393216
65537 Uint32Array 65536 655370
{ kind: 'stage', delay: false, logged: [], bad: [ 2, 0 ] }
{ kind: 'stage', delay: true, logged: [], bad: [ 2, 0 ] }
{ kind: 'hot', delay: false, logged: [], bad: [ 2, 0 ] }
{ kind: 'hot', delay: true, logged: [], bad: [ 2, 0 ] }
{
  kind: 'cold',
  delay: false,
  logged: [ 8193, 8194, 8195 ],
  bad: [ 0, 0 ]
}
{
  kind: 'cold',
  delay: true,
  logged: [ 8193, 8194, 8195 ],
  bad: [ 0, 0 ]
}
{"count":3,"times":[0.04088200000001052,0.025699000000031447,0.025479000000132146,0.0245070000000851,0.02468700000008539,0.024065999999947962,0.02437699999995857,0.02406699999983175,0.024177000000008775,0.029635000000098444,0.046391000000085114,0.024557000000186235,0.02443700000003446,0.02418600000009974,0.02419600000007449,0.02426700000000892,0.02419699999995828,0.024116999999932887,0.024296999999933178,0.02426700000000892,0.09261000000014974,0.025407999999970343,0.025368000000071333,0.024957999999969616,0.024587000000110493,0.024688000000196553,0.02500800000007075,0.024527000000034604,0.024576999999908367,0.02465699999993376,0.02479799999991883,0.024717000000009648,0.02465699999993376,0.02464700000018638,0.024706999999807522,0.024787999999944077,0.02479799999991883,0.024707000000034895,0.02461700000003475,0.025018000000045504,0.03999999999996362,0.026499999999941792,0.08398699999997916,0.02549900000008165,0.02459699999985787,0.02468799999996918,0.02443700000003446,0.024566999999933614,0.024396999999908076,0.024517000000059852,0.024627000000009502,0.024668000000019674,0.029934999999795764,0.10492899999985639,0.025799000000006345,0.025127999999995154,0.024916999999959444,0.024847000000136177,0.024886999999807813,0.025168000000121538,0.03749700000003031,0.024767999999994572,0.1104969999998957,0.025908999999955995,0.024877999999944223,0.05364099999997052,0.02559900000005655,0.024947999999994863,0.02497799999991912,0.024848000000019965,0.024777000000085536,0.024887000000035187,0.0248269999999593,0.024777999999969325,0.1240179999999782,0.026799999999866486,0.024998000000096,0.02475800000001982,0.024767999999994572,0.024736999999959153,0.045689000000038504,0.024757999999792446,0.02493800000002011,0.02432700000008481,0.024457000000211337,0.02409699999998338,0.030285999999932756,0.024276999999983673,0.024177000000008775,0.024307000000135304,0.023975999999947817,0.024357000000009066,0.024116999999932887,0.024257000000034168,0.02432700000008481,0.02412699999990764,0.024176000000124986,0.023936000000048807,0.023996000000124695,0.025388999999904627,0.042905000000018845,0.025237999999944805,0.024738000000070315,0.04257499999994252,0.0248980000001211,0.024627000000009502,0.024496999999882973,0.02437699999995857,0.024606999999832624,0.02441699999985758,0.024527000000034604,0.9020960000000287,0.06941499999993539,0.06046199999991586,0.024067000000059124,0.024317000000110056,0.02426700000000892,0.024317000000110056,0.024556999999958862,0.08164400000009664,0.04575999999997293,0.025399000000106753,0.024717000000009648,0.02461700000003475,0.028073000000176762,0.02407600000015009,0.06443699999999808,0.024296999999933178,0.024598000000196407,0.02476699999988341,0.024296999999933178,0.024286999999958425,0.0248980000001211,0.024517000000059852,0.02429600000004939,0.02457800000001953,0.024286999999958425,0.02443700000003446,0.02430699999990793,0.06405700000004799,0.03911900000002788,0.02492800000004536,0.024817999999868334,0.03176800000005642,0.17015799999990122,0.025948999999855005,0.02457800000001953,0.024627000000009502,0.024567000000160988,0.024657000000161133,0.02458699999988312,0.024748000000045067,0.024857999999994718,0.031187000000045373,0.12513899999999012,0.03174800000010691,0.032709000000068045,0.03251000000000204,0.031116999999994732,0.030386000000135027,0.04109200000016244,0.024977000000035332,0.025137999999969907,0.02539799999999559,0.024897999999893727,0.024728000000095562,3.9368300000001,0.03823699999998098,0.02535800000009658,0.024846999999908803,0.025007999999843378,0.024877999999944223,0.02524900000003072,0.025018000000045504,0.025137999999969907,0.02850300000000061,0.06785200000012992,0.02540899999985413,0.025137999999969907,0.024848000000019965,0.04036199999995915,0.025028000000020256,0.04765199999997094,0.024396999999908076,0.0242870000001858,0.056125000000065484,0.03079600000000937,0.04894400000011956,0.03289999999992688,0.0247269999999844,0.024396000000024287,0.024646999999959007,0.0242870000001858,0.02443700000003446,0.024477000000160842,0.024347000000034313,0.0247269999999844,0.0242359999999735,0.02432600000020102,0.02439700000013545]}
3 median/p95 ms 0.024767999999994572 0.06941499999993539
{"count":2800,"times":[0.17230100000006132,0.18568099999993137,0.1570169999999962,0.22766500000011547,0.15523599999983162,0.1520299999999679,0.14830499999993663,0.16350699999998142,0.15279099999997925,0.15430400000013833,0.15623699999991914,0.19649699999990844,0.15353299999992487,0.16282599999999547,0.15743799999995645,0.15282200000001467,0.1524410000001808,0.1509280000000217,0.153152000000091,0.15336299999989933,0.17530600000009144,0.1573080000000573,0.18282700000008845,0.15609599999993407,0.15611600000011094,0.15492500000004839,0.19042799999988347,0.15505499999994754,0.2033880000001318,0.8889259999998558,0.16053400000009788,0.6111450000000787,1.0268049999999675,0.18424900000013622,0.16490999999996347,1.1849039999999604,0.5079289999998764,0.1777190000000246,0.35619900000006055,0.520057000000179,0.4591049999999086,1.0442709999999806,0.16043300000001182,0.2213050000000294,0.19501500000001215,0.15758800000003248,0.15514499999994769,0.15458399999988615,0.15124900000000707,0.1491359999999986,0.14771399999995083,0.16753399999993235,0.22442000000000917,0.1501980000000458,0.14897500000006403,0.28396999999995387,0.16952599999990525,0.15743799999995645,0.15654700000004595,0.15402300000005198,0.4478879999999208,0.6575350000000526,0.16203500000005988,0.15774899999996705,0.1579589999998916,0.15135899999995672,0.17585699999995086,0.14954599999987295,0.14806399999997666,0.14817500000003747,0.1831369999999879,0.14817500000003747,0.510593000000199,0.16009200000007695,0.15786899999989146,0.16465999999991254,0.17308200000002216,0.1499269999999342,0.1478829999998652,0.14428799999996045,0.17626599999994141,0.15692799999987983,0.15495499999997264,0.19420500000001084,0.15147899999988113,0.1771889999999985,0.25824099999999817,0.14948599999979706,0.14987700000006043,0.19682800000009593,0.24390900000003057,0.148864999999887,0.3960700000000088,0.15764899999999216,0.30192699999997785,0.24623300000007475,0.2971900000000005,0.15581600000018625,0.15517500000009932,0.30663400000003094,0.6444460000000163,0.18497999999999593,0.15757899999994152,0.15897100000006503,0.15444400000001224,0.15412300000002688,0.3963300000000345,0.23363300000005438,0.15525499999989734,0.15624700000012126,0.15139899999985573,0.23897199999987606,0.15670699999986937,0.14924599999994825,0.14598100000011982,0.19955199999981232,0.15071900000020833,0.17173999999999978,0.14835500000003776,0.16329799999994066,0.3993950000001405,0.18429900000000998,1.0111409999999523,0.16203500000005988,0.15757800000005773,0.1536630000000514,0.14836500000001251,0.6883319999999458,0.30371900000000096,0.338792999999896,0.15981200000010176,0.21261200000003555,0.15426400000001195,0.1500980000000709,0.2839200000000801,0.28544299999998657,0.1484649999999874,0.14571100000011938,0.17647699999997712,0.14627200000018092,0.31558799999993425,0.17816999999990912,0.3209560000000238,0.15731800000003204,0.1886450000001787,0.2207250000001295,0.1757070000001022,0.15233000000011998,0.1498870000000352,0.252913000000035,0.15524499999992258,0.27443600000015067,0.3058130000001711,0.1525410000001557,0.2776610000000801,0.3890190000001894,0.15613600000006045,0.15530499999999847,0.1525010000000293,0.2043989999999667,0.21525599999995393,0.16631200000006174,0.15275099999985287,0.18092300000012074,0.1562659999999596,0.14789399999995112,0.14561000000003332,0.1447289999998702,0.14568999999983134,0.3254530000001523,0.15613599999983307,0.1534119999998893,0.1611640000000989,0.21771999999987202,0.18006199999990713,0.27354399999990164,0.15581599999995888,0.15552600000000893,0.15180000000009386,0.37311499999987063,0.4742280000000392,0.2855019999999513,0.5231120000000828,0.16953699999999117,0.7322689999998602,0.15794900000014422,0.42610500000000684,0.5018889999998919,0.1583100000000286,0.17456400000014582,0.14842399999997724,0.14680299999986346,0.6056169999999383,0.15735900000004222,0.31041000000004715,0.3526440000000548,0.1810840000000553,0.15581599999995888,0.3643609999999171,0.25485600000001796]}
2800 median/p95 ms 0.1611640000000989 0.6056169999999383
*/
