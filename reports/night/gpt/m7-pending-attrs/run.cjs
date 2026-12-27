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
  for(let k=full?0:4;k<6;k++){
   const x=S[k],y=p.A[k]
   if(mode!=='union'&&k>=4){
    if(!full&&(!shortcut||!(p.pending&(1<<k)))&&x[a]===y[b]&&x[a+1]===y[b+1]&&x[a+2]===y[b+2]&&x[a+3]===y[b+3])continue
    p.pending|=1<<k
   }
   y[b]=x[a];y[b+1]=x[a+1];y[b+2]=x[a+2];y[b+3]=x[a+3]
  }
  if(mode==='union'||full||(shortcut&&(p.pending&64))||p.A[6][j]!==S[6][i]){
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
    if(mode==="discard")p.pending=0;stats.skipped++;continue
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
for(const shape of ["near","apart","burst"]){let expected;for(const mode of (process.argv.includes("--reverse")?["union","split","discard"]:["discard","split","union"])){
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
  write(ctx,E,i=>bits[i>>>8]=1)
  for(let j=0;j<dyn.length;j++){const i=dyn[j]=all[(j*13+f)%all.length];views[4][i*4+1]=f}
  if(f%5===1)views[6][dyn[90]]=f
  const t=performance.now()
  for(let b=0;b<bits.length;b++)if(bits[b])removed|=1<<(b>>>5)
  a.step(false,false,bits,mask,removed)
  if(f>8)times.push(Math.round((performance.now()-t)*1000))
  a.present(f,reference(),f%8===0)
 }
 const bytes=a.stats.bytes-base
 console.log(times.join(','))
 times.sort((a,b)=>a-b)
 console.log(shape,mode,a.stats.bad,bytes,times[15],times[30])
 if(mode==='discard'){assert(a.stats.bad>0);continue}
 assert.equal(a.stats.bad,0)
 if(expected===undefined)expected=bytes
 else assert(mode==="union"?bytes>=expected:bytes<=expected)
}}/*
M7/M4 Astra 供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。接本人 fb269eb 合并页模型。
node reports/night/gpt/m7-pending-attrs/run.cjs game/bldg.js game/city.js game/fall.js
默认 normal，追加 --reverse 反序。s 前缀另加 --shortcut（首次两轮后加入，同页属性已有待传标记就跳过比较直接复制）。
每步300删除、交替留50并跨类复用、3300个rooms候选旋转位置更新、2800动态写入，每五步单改一个时间值。真实函数片段配合成输入。near 同页，apart 分页，burst 每四步散写。每组40步，前8步不计时。原始微秒序列下一行为场景、策略、可见页属性失败次数、累计模拟上传字节、step中位和P95微秒，不含登记、提交及核验。
union 三属性同传，split 按 Uint32 位比较分开复制，移动排名或出生强制全量，每页累计属性位到模拟提交，范围共用。discard 跳过显示就清位，每轮三场景分别失败51、81、68次。四轮正确策略共960步顺序计数及可见属性通过。拆分分别少22.9%、12.1%、8.7%模拟字节，同页四轮CPU中位均更慢，短路也未稳定改善。不推荐集成。未测真实上传、GPU或整帧，无游戏补丁。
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
1248,1508,1092,1244,1559,1366,1062,3582,1591,1212,1349,1274,1508,1286,1779,1470,2406,1204,1040,1134,1043,1354,1058,1201,924,1060,1005,1135,1116,3108,1095,1289
near discard 51 28660044 1244 3108
2328,1640,2727,1493,1640,2714,3296,3111,1338,3600,2025,1684,3085,3474,1232,1627,1349,1564,1234,1872,3316,3677,1185,1763,3712,3952,3247,3372,1276,3873,1332,1462
near split 0 30707000 1872 3873
1755,2931,2950,1805,3302,1520,3330,3489,2645,1295,2691,1327,2873,2020,1035,1339,3208,1383,2030,1313,1173,1325,3188,1971,3346,1406,3057,1317,1123,1320,1204,1454
near union 0 39842708 1755 3346
3329,1751,2014,2008,3274,3641,3527,1506,3478,1650,1705,3642,4254,1684,3526,1483,3598,1501,1532,3579,2141,1838,1436,3569,1412,3558,2494,1602,2215,1567,1493,3751
apart discard 81 30389668 2014 3751
1775,1584,1559,3901,1320,1644,2289,3513,1552,1832,3517,3568,1413,1665,2836,1634,1487,4217,1522,1457,1377,1586,1813,1468,3635,4181,1355,2199,2862,1506,1369,1552
apart split 0 35032188 1634 4181
3326,3491,1377,1666,2150,1408,1953,2678,1432,1544,2474,1494,3383,3253,3293,1765,1279,1944,1271,3698,1750,2556,1348,3556,3594,1630,1396,1412,1655,1871,3397,1592
apart union 0 39854012 1765 3594
1381,3565,2218,2929,2074,1518,1409,4872,1555,1622,3421,4998,1437,1603,1505,5109,1464,3747,1901,5760,3430,2812,1330,12574,4120,1936,1451,3167,2504,1953,1394,3834
burst discard 68 33328780 2074 5760
1869,1535,1452,3051,1432,1444,1380,3851,3050,2272,1464,3516,1431,1518,1352,5422,1424,1696,1676,3033,1430,1655,2910,3054,1520,1652,1389,4883,3138,1588,1377,4819
burst split 0 36419948 1652 4883
1268,1354,4023,3771,1831,3699,3258,3131,1386,1354,1213,4800,1230,1359,1205,4572,1200,1320,1277,5392,2435,2336,1197,4785,1262,1538,2429,2932,1480,1950,1209,2807
burst union 0 39891560 1538 4800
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
4502,5210,1701,2423,2995,3933,3294,3335,908,1721,1344,1063,805,966,1024,3635,794,1213,983,2494,974,3073,1148,1208,3506,1984,825,4305,752,1072,1381,1057
near union 0 39842708 1344 4502
4762,5900,4433,8554,3743,3812,4133,4195,1226,4919,3671,3820,1384,1640,2388,3123,2713,2848,3319,4422,1663,1773,3916,2496,3384,3513,3420,2490,1217,3007,1358,3155
near split 0 30707000 3319 5900
3658,1837,2710,3042,4208,1447,1345,2697,1156,1418,2299,1452,1202,3004,2476,3751,1306,3158,4429,1501,5496,4266,1328,3141,1932,3176,4915,5147,3590,3492,1843,3081
near discard 51 28660044 2710 5147
3099,1884,2269,4948,3792,1748,2962,1535,1354,6923,5890,4009,7014,4216,2298,4489,4192,3153,1574,4124,1917,1665,3565,6674,5248,1517,4127,2695,2837,4231,4728,4029
apart union 0 39854012 3565 6923
4184,3224,3005,3801,2866,5037,4293,3091,4577,6697,1589,3311,2440,2723,3822,3313,3525,3857,3357,1641,3496,2360,4412,1728,4066,3886,3171,3107,2074,4684,1635,1629
apart split 0 35032188 3311 5037
3917,6807,5408,2827,1490,1938,6646,3543,3620,4493,3582,2481,2407,2237,3940,2711,2807,3889,4672,1851,1608,3120,4216,2602,3574,2115,2274,2250,1699,1852,2879,2628
apart discard 81 30389668 2807 6646
2305,2737,1502,6404,4857,6541,3487,7700,4747,2950,3726,8496,3335,2993,4672,6358,2708,1715,1722,6447,2581,1716,4229,4329,1627,3450,2535,5882,3990,4934,1971,5341
burst union 0 39891560 3487 7700
2202,1551,3102,4953,2942,4059,6461,6198,3644,5535,3837,5935,2919,2076,4155,7112,3456,4855,4677,4162,1963,1614,3539,5309,1757,3110,1517,5424,4502,2086,3675,6715
burst split 0 36419948 3675 6715
2843,1491,2308,3532,1675,3011,1478,7441,3539,2894,1556,8267,2746,4221,1378,6316,1457,3076,2360,6074,2479,3054,3532,6782,1681,4499,1376,5519,3490,3125,4432,6358
burst discard 68 33328780 3054 7441
snormal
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
4737,4100,4912,1226,2023,1773,2164,2360,3888,3994,866,3706,821,1112,1013,4194,5701,1096,897,7630,1925,1143,1262,1157,1921,2721,1580,3432,2877,1219,1021,2361
near discard 51 28660044 1925 5701
1876,1485,2703,3714,3295,6100,3574,3343,5247,5438,1495,4762,1074,1606,3513,4487,1249,1700,3069,2146,1041,2870,1502,1337,1268,1611,3516,2782,1976,2963,2437,1395
near split 0 30707000 2437 5438
2080,12930,8503,1830,1745,4446,2125,1312,1253,3869,2210,1954,3963,1419,1231,1567,4581,3131,1729,2471,2881,3206,1517,2043,1654,79358,1420,4144,1732,3738,1592,1329
near union 0 39842708 2043 12930
1317,6570,1718,12695,8498,5345,3643,2720,1489,1457,2882,2985,2799,1891,1962,3042,2383,3273,2556,4397,3397,2323,1373,4161,1686,3644,1371,3458,1266,1503,1295,1812
apart discard 81 30389668 2556 8498
5282,1557,1429,1478,2900,3721,1734,4766,1425,1494,1410,3798,2916,4898,1381,2019,2645,2748,2265,1706,1713,2802,5350,1546,1996,1550,3093,4497,1480,1558,1515,2136
apart split 0 35032188 1996 5282
1600,3388,5614,1984,4391,6774,1260,2620,1984,1621,3646,3325,1319,2474,2083,3612,1594,2380,3008,3367,3367,4007,1290,2324,4710,3154,1531,2990,3007,2934,3108,2540
apart union 0 39854012 2934 5614
2580,1619,2013,7359,2709,2349,6757,7973,6224,1605,3257,4844,5836,5134,3591,7762,1476,5005,1548,10628,2954,3522,2606,7930,3555,3629,1343,3886,2922,2243,3823,5490
burst discard 68 33328780 3555 7973
1583,1938,2972,5395,4296,1928,2659,7368,3466,1854,4416,6110,3342,1691,1474,6016,5600,3279,1880,5421,3145,4094,1679,6440,3560,1878,3127,3569,1304,3356,1533,5970
burst split 0 36419948 3279 6440
1457,3442,5198,6102,3033,2004,1296,7929,3016,2341,1544,5777,1365,3667,2374,3098,3343,3400,1295,11197,3570,2619,1510,6798,1532,2436,9234,6988,2397,3325,1557,5664
burst union 0 39891560 3033 9234
sreverse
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
4689,3296,3751,2647,783,1115,857,1072,1357,1114,2246,3889,3131,2883,799,2661,1007,964,872,2376,1739,1081,740,1606,715,2312,1705,1137,1529,1293,2786,1986
near union 0 39842708 1529 3889
3280,3160,3159,3793,1131,4469,2377,5882,2101,1341,3056,4857,5100,2472,2107,3425,4128,3324,4530,3446,4007,3815,2548,1751,1287,1645,1059,3195,1216,3483,2671,1775
near split 0 30707000 3159 5100
4840,2894,6570,7406,6754,5087,4126,4013,1270,2587,2907,1731,1119,3077,2104,1965,1196,1910,2559,3530,1398,2444,1202,1765,1811,2508,2221,2520,2189,1958,1806,1809
near discard 51 28660044 2221 6754
1763,2278,3196,3163,2719,2250,1999,1392,2853,2279,1240,1981,1491,2715,2007,1652,1660,2010,1288,2339,2064,2729,2382,2297,1352,1864,2365,2038,2764,1580,1265,2317
apart union 0 39854012 2038 3163
2911,1597,2644,1726,1505,2283,1345,2485,1440,2134,3249,2235,1810,2085,2287,1738,2316,2477,2608,3366,2024,2126,1817,2296,1752,1435,2000,3599,2115,2497,2955,1867
apart split 0 35032188 2126 3366
4557,6031,3643,7168,4135,3392,2590,3415,7333,5233,3509,3175,3192,1516,1462,2650,4241,2166,1249,1442,2200,1794,2462,3844,3102,2426,1338,1826,1497,2524,1400,3172
apart discard 81 30389668 2650 7168
1888,3305,1343,7010,2758,1844,2142,4191,1636,2401,1399,6065,6001,2798,1465,6271,2303,2987,2501,6547,1820,1939,2733,3049,1708,1714,3084,3465,1242,1595,1390,5231
burst union 0 39891560 2401 6547
2152,2000,1392,4564,3259,1769,1498,4709,3058,4479,1526,3129,2760,5176,1485,6109,1804,1397,1681,4951,1634,1804,1553,5015,2272,3456,2577,3517,3820,1425,1375,4035
burst split 0 36419948 2272 5176
1453,1889,1453,8064,2495,1549,4221,4686,2214,2023,2424,4365,1669,2526,1299,6321,3605,2616,1348,4691,1482,1463,1858,3999,2468,3710,1690,4595,2779,1768,2610,3238
burst discard 68 33328780 2468 6321
*/
