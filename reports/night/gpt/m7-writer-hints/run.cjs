const shortcut=process.argv.includes("--shortcut")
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
function model(size,parts,threshold=-1,cap=Infinity,policy,mode){
 const Id=policy==='signed'?Int32Array:policy==='unsigned'?Uint32Array:choose(N)
 const half=true,offset=half?0:N,ties=new Uint8Array(7)
 let valid=false; const prev=policy==="mixed"?new Uint8Array(N):null
 const L=[],np=Math.ceil(N/size),dirty=new Uint8Array(np)
 const rank=policy!=='full'?new Uint16Array(half?N:2*N):null
 const timings=[[],[],[],[]], queue=new Uint32Array(4*110)
 for(let t=0;t<2;t++)for(let lo=0;lo<N;lo+=size){
  const hi=Math.min(N,lo+size),A=widths.map(w=>new Uint32Array((hi-lo)*w))
  L.push({pending:0,ranges:new Uint16Array(4*Math.max(1,parts)),t,lo,hi,A,shadow:A.map(a=>new Uint32Array(a.length)),id:new Id(hi-lo),n:0})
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
  const need=mode==='hint'&&!full?hints[i>>>13]:112
  if(mode==='hint')p.pending|=need
  for(let k=full?0:4;k<(need&32?6:5);k++){
   const x=S[k],y=p.A[k]
   if(mode==='split'&&k>=4){
    if(!full&&(!shortcut||!(p.pending&(1<<k)))&&x[a]===y[b]&&x[a+1]===y[b+1]&&x[a+2]===y[b+2]&&x[a+3]===y[b+3])continue
    p.pending|=1<<k
   }
   y[b]=x[a];y[b+1]=x[a+1];y[b+2]=x[a+2];y[b+3]=x[a+3]
  }
  if(mode==='hint'?(need&64):mode==='union'||full||p.A[6][j]!==S[6][i]){
   p.pending|=64;p.A[6][j]=S[6][i]
  }
 }
 function step(reset,refresh=false,blocks=null,staticBits=null,removed=0){
  const t0=performance.now()
  dirty.fill(reset?1:0)
  for(let k=0;k<np;k++)if(removed&(1<<k))dirty[k]=1
  if(staticBits&&policy==="pages")for(let w=0;w<staticBits.length;w++)if(staticBits[w])dirty[w>>>8]=1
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
  flags.fill(refresh?1:0)
  if(blocks)for(let b=0;b<blocks.length;b++)if(blocks[b])flags.fill(blocks[b],b*256,(b+1)*256)
  for(let i=0;i<dyn.length;i++)flags[dyn[i]] ||= 1
  for(let i=0;i<edit.length;i++)flags[edit[i]]=2
  if(staticBits)for(let k=0;k<staticBits.length;k++)for(let m=staticBits[k];m;m&=m-1)flags[k*32+31-Math.clz32(m&-m)]=2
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
    if(process.argv.includes("--drop")&&mode==="hint")p.pending=0;stats.skipped++;continue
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
     if(mode!=='union'&&k>=4&&!(p.pending&(1<<k)))continue
     const w=widths[k]
     const q=calls*4;queue[q]=h;queue[q+1]=k;queue[q+2]=lo*w;queue[q+3]=hi*w
     calls++;stats.bytes+=(hi-lo)*w*4
    }
   }
   R.fill(0);p.pending=0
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


const fall=fs.readFileSync(process.argv[4],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(fall)+'\0'+fall).digest('hex'),'63f6db973545741c8721730496f3f9fb6fc72168')
const ST=new Uint8Array(N),TY=new Uint8Array(N).fill(4),P=Float32Array.from({length:24},(_,i)=>i+1)
const ctx={ST,TY,P,X:new Float32Array(3*N),Q:new Float32Array(4*N),iC:new Float32Array(S[2].buffer),iD:D,iP:new Float32Array(S[4].buffer),iQ:new Float32Array(S[5].buffer),clamp:(x,l,h)=>Math.max(l,Math.min(h,x)),B:{su:2,sv:2},u0:0,w0:0,y0:0,h0:2,n0:0,n1:3,n2:6,n3:9,n4:12,n5:15,n6:18,n7:21,q0:{x:.6,y:0,z:0,w:.8},cr:.8}
const loop=fall.split('\n').slice(1613,1631).join('\n')
const write=Function('ctx','E','mark','const {'+Object.keys(ctx)+'}=ctx;'+loop.replace('const e =','mark(n);const e ='))
edit=new Int32Array(0)
const all=[]
for(let i=1;i<N;i++)if(i%4){D.fill(1,i*4,i*4+3);B[i*4+3]=[0,1,.5][i%3];ST[i]=1;all.push(i)}
const bits=new Uint8Array(Math.ceil(N/256))
const born=Function('put','n','B','u','y','v','su','sy','sv','ty','crack',src.split('\n').slice(311,324).join('\n'))
const views=S.map(a=>new Float32Array(a.buffer))
function put(k,n,...vals){views['ABCDPQ'.indexOf(k[1])].set(vals,n*4)}
const mask=new Uint32Array(N/32)
const body=src.slice(src.indexOf('  const kill ='),src.indexOf('  Bd.hid = []'))
const hints=new Uint8Array(7)
const spin=process.argv.includes("--spin"),omit=process.argv.includes("--omit")
for(const shape of ["near","apart","burst"]){let expected;for(const mode of (process.argv.includes("--reverse")?["union","split","hint"]:["hint","split","union"])){
  for(const a of S)a.fill(0)
  ST.fill(0)
  for(const i of all){ST[i]=1;D[i*4]=1;B[i*4+3]=[0,1,.5][i%3]}
  const Bd={stand:all.length,at:{iD:{array:D}}}
  const pool=Function('ST','Bd','MAXP','unqueueCrack','let fn=0;const FR=new Int32Array(MAXP);'+body+';return {kill,pop:()=>FR[--fn],size:()=>fn}')(ST,Bd,N,()=>{})
 const a=model(8192,8,4096,'slack','pages',mode)
 dyn.fill(0);a.step(true);a.present(0,reference(),true)
 const base=a.stats.bytes,times=[]
 for(let f=1;f<=40;f++){
  bits.fill(0);mask.fill(0)
  let removed=0
  const offset=(f%6)*6144
  for(let j=0;j<300;j++){
   const i=all[offset+j]
   pool.kill(i);removed|=1<<(i>>>13)
  }
  while(pool.size()>(f%2?50:0)){
   const i=pool.pop()
   ST[i]=1;Bd.stand++
   born(put,i,{x:f,z:i,w:5,d:6,h:7,a:0,sd:f,st:[0,1,.5][(i+f)%3],fh:3,c:1,s:0,y0:4,brk:0,burn:0},f,0,0,1,1,1,4,n=>views[6][n]=f)
   mask[i>>>5]|=1<<(i&31)
  }
  assert.equal(Bd.stand+pool.size(),all.length)
  const spread=shape==='burst'&&f%4===0
  const start=shape==='near'?offset:(f+3)%6*6144
  const E={e:Array.from({length:3300},(_,j)=>all[spread?(j*11+f)%all.length:start+j])}
  ctx.q0.x=f/100;ctx.q0.w=Math.sqrt(1-ctx.q0.x**2);P[0]=f
  const t=performance.now()
  write(ctx,E,i=>bits[i>>>8]=1)
  for(let j=0;j<dyn.length;j++){const i=dyn[j]=all[(j*13+f)%all.length];views[4][i*4+1]=f}
  if(spin)for(let j=0;j<dyn.length;j+=19){const i=dyn[j];views[5][4*i+1]=f/100;views[5][4*i+3]=Math.sqrt(1-(f/100)**2)}
  if(f%5===1)views[6][dyn[90]]=f
  if(mode==='hint'){
   hints.fill(16)
   if(spin&&!omit)for(let j=0;j<dyn.length;j+=19)hints[dyn[j]>>>13]|=32
   if(f%5===1)hints[dyn[90]>>>13]|=64
  }
  for(let b=0;b<bits.length;b++)if(bits[b]){
   removed|=1<<(b>>>5)
   if(mode==='hint')hints[b>>>5]|=32
  }
  a.step(false,false,bits,mask,removed)
  if(f>8)times.push(Math.round((performance.now()-t)*1000))
  a.present(f,reference(),f%8===0)
 }
 const bytes=a.stats.bytes-base
 console.log(times.join(','))
 times.sort((a,b)=>a-b)
 console.log(shape,mode,a.stats.bad,bytes,times[15],times[30])
 
 assert.equal(a.stats.bad,0)
 if(expected===undefined)expected=bytes
 
}}
/*
M7/M4 Astra 供 Claude 评阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。接本人 2b15498。根目录运行
node reports/night/gpt/m7-writer-hints/run.cjs game/bldg.js game/city.js game/fall.js
normal 默认，reverse 加 --reverse。首轮误继承跳过显示清标记的负对照，失败51次，fail 留原输出，可加 --drop 复现。修复后跑正反，再增加 spin 加 --spin，omit 加 --spin --omit 故意漏登记独立旋转，预期断言失败166次页属性失配。
56000槽，三种合成场景同页、分页、周期散写。每步300删除、交替留50再回填、3300 rooms候选、2800动态写入、每五步改一项时间。提取主线片段，模拟输入。hint 每8192槽一字节，位置默认复制，rooms块登记旋转，时间独立标记，出生和换位全量。split 按位比较，union 三属性一并提交。每组40步，前8步不计时。原始微秒序列后为场景、策略、可见页属性失配、累计模拟上传字节、中位、P95微秒。本轮含 rooms 和独立动态写入与标记和压实，不含删除出生、呈现和校验，不能和上轮直接比耗时。
三轮有效1080步顺序和可见属性通过。hint 常规省8.6%至22.8%，spin 每19个动态槽额外改一次旋转，覆盖多页，节省降至约4.3%，CPU无稳定改善。未测真实分布和GPU，不推荐集成，无游戏补丁。
fail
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
4793,5252,1071,5387,1197,2677,1099,1768,3370,4317,940,3333,1050,2246,972,1469,958,3735,1970,3451,3910,1346,897,1971,949,2251,3820,2137,2565,3026,919,1107
near hint 51 28676376 1971 5252
normal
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
2569,2663,3233,1570,3041,3780,1642,1564,991,2704,1484,2387,1065,1149,1127,1650,1117,3798,991,1586,963,3947,1621,2880,1138,1267,1202,1942,3250,1209,2294,1531
near hint 0 30739628 1586 3798
2841,3161,1900,1912,3719,12380,4895,7250,4818,4554,9125,8038,4817,2518,3907,1652,1369,3394,3309,1797,2351,3076,2519,2811,2532,3434,4150,2003,1966,1804,1422,2379
near split 0 30707000 2841 9125
3467,3316,3991,3378,6096,6004,9621,7641,7824,9339,6280,7237,3128,1550,1438,3554,2577,4240,1989,6102,1380,3941,2501,5848,2529,4762,1449,1546,2742,1709,3246,1987
near union 0 39842708 3378 9339
4043,5074,1604,4218,87081,2001,3243,6968,3420,5145,4727,3579,5027,1666,3421,2724,6926,4609,4007,1791,2215,2663,5299,4786,2091,3831,1576,3484,1641,3640,2092,3378
apart hint 0 35064856 3484 6968
1818,3211,3816,1946,2387,5359,5158,4235,3191,2561,5141,1745,3970,2518,3976,3851,2133,4412,3756,1818,2246,4047,4701,7592,4027,2929,2578,3610,3276,3439,3118,5069
apart split 0 35032188 3439 5359
3548,3919,7523,2925,3106,6690,2626,2753,4103,4375,5368,5560,1653,4063,3339,4453,1549,1845,1447,1935,3431,6220,5861,5653,6095,1714,1709,2954,4789,6463,2223,5390
apart union 0 39854012 3548 6690
2663,1648,2237,7848,1951,3540,1847,7565,3879,4251,3432,8998,5083,4167,2949,10403,3777,3527,4132,4160,3897,3617,2703,5478,2863,2787,2094,4768,3431,4216,2207,4266
burst hint 0 36452716 3617 8998
4499,3975,2076,7436,4872,3926,3639,4962,3289,2020,1652,6156,4006,1889,2429,3770,4057,3053,3271,6139,3999,3392,9147,6432,2329,2275,1755,7045,2525,4083,2385,5910
burst split 0 36419948 3770 7436
2671,4734,1617,5884,2010,2846,5365,4071,3458,2191,1624,7629,2773,2345,2102,4154,4286,2710,1570,4786,1602,3122,1574,4285,1755,4890,1713,5700,2696,4843,1830,3391
burst union 0 39891560 2773 5884
reverse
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
4275,2142,1223,4917,1197,3174,1337,4279,1508,1159,4555,2002,4040,1280,3590,1260,1088,1295,1252,2405,4328,1461,1356,1255,957,1174,2406,1367,3601,1322,1857,1105
near union 0 39842708 1367 4555
1686,4503,1380,6123,1624,2841,1287,2143,1423,3447,4019,2693,3796,1623,1398,4573,4096,2567,2270,2927,2498,2265,1500,4477,1725,3583,2483,3968,1947,1772,1299,4751
near split 0 30707000 2483 4751
2828,2306,3255,3203,1644,2149,4910,1619,1300,1645,1628,2046,4382,1881,1533,4117,4788,3561,1754,3175,2884,1486,1688,1863,1583,4217,1958,1482,2029,1594,1312,2024
near hint 0 30739628 1958 4788
3704,1793,3035,3203,2765,4618,2492,2928,2890,1675,4467,1664,4414,1910,1777,1667,2052,4609,3891,2385,2172,2562,2336,2667,2989,2536,2645,2426,1517,2080,1620,1735
apart union 0 39854012 2492 4609
3159,2292,1601,3170,1813,2038,3008,3359,5174,2730,3768,1676,1918,3701,3128,3438,2987,1754,2064,1832,1665,2754,2593,1837,1999,3733,3298,1704,1710,2233,1831,2453
apart split 0 35032188 2292 3768
2583,4184,2640,3482,2388,3095,2489,1822,3456,1537,1611,2378,1758,1668,2884,1519,2055,2528,2779,3487,2505,2874,2734,1581,2287,1803,1463,2411,2049,1557,1401,1970
apart hint 0 35064856 2378 3487
3891,3557,3001,4025,2921,1757,3448,4903,2577,4428,1536,13361,2158,6915,3067,7612,4659,4986,2243,6703,4767,5710,4296,4794,2885,4284,2905,4744,3069,1983,1605,7374
burst union 0 39891560 3891 7612
3608,2074,2293,6065,2731,2821,3585,4217,1688,3508,1880,3466,1532,1742,3211,5435,1826,6558,2796,4850,2984,3413,3021,4937,3696,1834,1727,3777,2333,2028,1616,4258
burst split 0 36419948 2984 6065
5404,3000,4111,6315,2624,3021,1768,9931,2047,2647,1963,9287,5532,1889,1397,5831,1479,2394,1532,5066,1740,3004,1664,6653,1975,2906,1460,3918,1526,1608,1419,7103
burst hint 0 36452716 2624 9287
omit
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
6233,3237,3854,4240,1355,3322,4960,3764,3370,3980,2810,9121,6013,2282,2596,1769,4160,5526,2350,4196,964,2315,3280,2679,3544,5326,5786,5511,1145,3282,1522,1936
near hint 166 30739628 3322 6233
node:assert:152
  throw new AssertionError(obj);
  ^

AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:

166 !== 0

    at Object.<anonymous> (/workspace/scratch/189535fb8393/writers747/run.cjs:303:9)
    at Module._compile (node:internal/modules/cjs/loader:1941:14)
    at Object..js (node:internal/modules/cjs/loader:2072:10)
    at Module.load (node:internal/modules/cjs/loader:1663:32)
    at Module._load (node:internal/modules/cjs/loader:1453:12)
    at wrapModuleLoad (node:internal/modules/cjs/loader:261:19)
    at Module.executeUserEntryPoint [as runMain] (node:internal/modules/run_main:154:5)
    at node:internal/main/run_main_module:33:47 {
  generatedMessage: true,
  code: 'ERR_ASSERTION',
  actual: 166,
  expected: 0,
  operator: 'strictEqual',
  diff: 'simple'
}

Node.js v24.24.0
spin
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
2514,6451,5650,6152,5086,3460,2152,4905,2591,5732,1352,1252,1958,2276,3168,3317,1011,2152,1138,1144,1258,1267,1075,1493,1468,5347,1835,3927,1452,4381,1002,1766
near hint 0 38139644 2152 6152
3659,7812,4275,5375,3362,7441,6826,5326,4229,10291,6748,10409,7304,5364,4654,5395,2940,4526,2020,2614,1979,3197,4261,1765,2086,1638,1723,1943,2287,1891,1449,3943
near split 0 38107016 3943 10291
5862,7465,3494,5741,1842,2169,4219,3845,1337,1755,1282,4496,1282,2131,1274,2231,1668,1685,2682,3099,3323,2371,1614,1477,1501,3080,2904,1509,2611,1941,1414,3124
near union 0 39842708 2169 5862
3025,4085,2881,1747,2728,2060,1749,4293,2007,2887,3818,3533,1671,3017,1593,3251,3644,4744,1563,3818,6603,2315,2464,3876,2381,1743,5209,3758,1458,1930,2085,3175
apart hint 0 38149944 2881 5209
2451,1662,4514,1858,1772,1800,2925,1964,2378,3472,2042,2251,2482,2016,4284,4167,2330,1829,2806,2454,3219,4104,2178,4332,2516,1764,1636,2534,2399,2209,4935,1862
apart split 0 38117276 2378 4514
1687,2428,3285,2576,2322,1908,1477,1671,3597,2474,2521,4475,1650,2696,3381,4147,2160,3088,1576,2020,3918,1722,2160,2187,3607,2507,3384,3108,1586,1772,2699,3272
apart union 0 39854012 2474 4147
1998,1840,1625,5714,3961,4723,4474,7476,3873,7714,5585,10973,5774,7318,1890,4374,4499,3375,1684,5938,3518,3008,2036,5446,3037,1701,2298,4265,3951,4045,2139,3892
burst hint 0 38183884 3951 7714
2411,1633,4688,6091,2816,3053,1650,4794,3362,3285,3208,4672,5428,3331,4724,5807,3843,1752,2015,7736,2408,3338,2105,6089,3589,2894,1971,4810,1603,2218,2675,5299
burst split 0 38151116 3285 6091
1486,1597,1598,5503,1627,2861,2718,3654,1850,2043,2574,5307,1470,2048,1457,4995,2889,2640,2722,3130,2717,3711,1535,3305,2524,1690,1577,6676,2684,1745,2154,3557
burst union 0 39891560 2574 5503
*/
