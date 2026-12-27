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
 function step(reset,refresh=false,blocks=null){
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
  flags.fill(refresh?1:0)
  if(blocks)for(let b=0;b<blocks.length;b++)if(blocks[b])flags.fill(1,b*256,(b+1)*256)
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
for(const shape of ['local','scatter','repeat','dense']){
 const E={e:shape==='dense'?all: Array.from({length:3000},(_,j)=>all[shape==='scatter'?j*13:shape==='repeat'?j%97:j+6000])}
 for(const mode of (process.argv.includes('--reverse')?['block','page','full']:['full','page','block'])){
  ctx.iP.fill(0);ctx.iQ.fill(0);dyn.fill(0)
  const a=model(8192,8,4096,'slack','mixed')
  a.step(true);a.present(0,reference(),true)
  const startBytes=a.stats.bytes, times=[]
  let mask=0
  function mark(i){mask|=1<<(i>>>13);if(mode==='block')bits[i>>>8]=1}
  for(let f=1;f<=72;f++){
   P[0]=f;ctx.q0.x=f/100;ctx.q0.w=Math.sqrt(1-ctx.q0.x**2)
   const t=performance.now()
   mask=0;bits.fill(0);write(ctx,E,mark)
   if(mode==='page')for(let k=0;k<7;k++)if(mask&(1<<k))bits.fill(1,k*32,k*32+32)
   a.step(true,mode==='full',mode==='full'?null:bits)
   if(f>12)times.push(Math.round((performance.now()-t)*1000))
   a.present(f,reference(),true)
  }
  assert.equal(a.stats.bad,0)
  console.log(times.join(','))
  times.sort((a,b)=>a-b)
  console.log(shape,mode,(a.stats.bytes-startBytes)/72,times[29],times[56],a.stats.bad)
 }
}
/*
M7/M4 Astra，供 Claude 评审。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。接本人 6d29ca4。基线根目录执行
node reports/night/gpt/m7-refresh-blocks/verify.cjs game/bldg.js game/city.js game/fall.js
第二轮末尾追加 --reverse。首轮后仅增加反序选项。
模拟超过2800条登记后的回退。提取 rooms 普通 ST1 插值循环，合成56000槽，四分之一空槽，含双网格共用。每步重扫排名，动态复制分别覆盖全池、8192槽页、256槽块（219字节标记，须从首次写入开始登记）。局部连续3000件、间隔13个有效槽、97件重复写3000次、全部42000件。每行样本后为场景 策略 每步模拟上传字节 中位及P95微秒 页属性错误。每组72步，前12步不计时，含插值登记重扫复制，不含参考、模拟上传及GPU。两轮1728步顺序与属性均通过。
局部块刷新比全量少92.69%，两轮CPU中位均下降。散写节省小，密集无字节收益且首轮块刷新尾延时更差，不建议无条件替换。未覆盖漏登记、静态替换或真实帧内分布。无游戏补丁。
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
2013,2060,1724,18442,3701,3409,3251,2690,2931,2927,2085,3096,2468,1874,2727,5012,2914,2282,2028,1735,1877,2766,1596,2894,2163,1815,2847,2851,1988,3556,4312,1784,1750,1696,4413,2240,1788,2528,2569,3002,2385,2809,3699,1734,1693,3319,2303,2692,1673,1940,1784,1843,1559,1816,1602,1592,3959,1598,2802,2372
local full 2016000 2303 4312 0
4804,3958,2700,2375,1817,2330,1609,2635,3431,3218,1454,1670,1792,2984,1501,1457,1507,1993,1627,1512,1265,1394,1622,2338,1541,1790,1403,1721,1692,1277,1752,1972,2390,2804,2402,1924,1579,1659,1542,1423,1568,2066,1600,1552,1430,1257,1425,3186,1286,1443,1428,1923,1863,1669,1613,1757,1658,1602,2010,1647
local page 589824 1659 3218 0
1436,1451,1479,2989,2745,2400,1207,1228,1136,1914,1441,2177,960,1977,1284,1435,948,936,1114,2209,1706,1876,2383,1164,1217,1132,1694,1538,1432,1238,1130,1161,1573,1502,2271,3032,1562,1695,1248,1620,1524,1351,2003,1177,1170,1509,1643,1566,1471,2598,1372,1056,1347,1025,1695,1011,2213,1363,1136,1588
local block 147456 1451 2598 0
3751,3135,3415,3934,3024,4163,4340,3006,3693,3319,3498,3992,4091,3797,3400,4371,3071,4481,2917,3414,3327,6294,4137,4006,3804,6032,7258,7154,2990,3170,3102,3505,7544,6759,2496,2472,3520,2657,2399,3435,5366,5671,2568,5154,3425,3504,4024,4095,3576,3038,3862,4132,3700,4593,3659,2846,5291,5481,2688,4218
scatter full 2016000 3693 6759 0
4531,4814,3131,4591,6803,5809,3484,4028,3357,2903,3388,3834,2698,4733,3387,4153,2934,6000,5906,4427,3320,5469,3446,3878,4912,3183,4520,5905,2888,8976,3442,4308,3175,4599,4176,4594,6580,3546,3317,6542,3747,3385,3574,5143,4655,3675,3659,4057,4483,3748,3730,3412,4216,3499,3363,3551,4162,2909,3498,3639
scatter page 2016000 3748 6542 0
3961,7553,4445,3719,3238,2486,3852,2912,4195,2840,5287,3183,6162,3096,2804,2736,3178,2799,3131,2799,2901,2490,2801,2946,2748,2645,2666,3451,4375,2764,2964,3822,2932,5278,4768,4801,4698,3944,3377,3501,3246,3401,4159,3095,3339,3019,3188,3646,4104,4934,4073,3459,3043,3815,2917,3379,3026,3667,3399,3880
scatter block 1880064 3339 5278 0
2785,2982,3796,2262,2547,2726,2859,3328,3148,3749,3369,2985,2843,3861,2346,3082,2847,2961,3348,3690,3798,3612,7246,3395,3079,4069,3496,3572,4169,2827,3206,2592,4226,3207,4865,2915,2666,3324,3495,3654,3155,3717,3653,2578,3460,3733,4974,5846,3932,3103,3691,4194,8477,3949,4474,2693,3358,3303,3236,3278
repeat full 2016000 3348 4974 0
2491,3414,1358,1293,1399,1184,1720,1373,1565,1745,1405,1310,1988,1089,1425,1733,1207,1525,1323,2704,1369,1146,996,1034,1076,1166,1027,1948,1406,1059,2598,2224,2035,2335,2842,1332,1901,1384,2467,1554,1528,1735,1456,2343,2066,1745,1043,1590,1395,1288,1039,1323,1104,1316,1637,1994,1835,1416,2147,3286
repeat page 294912 1425 2704 0
1035,1917,1079,2869,1298,1084,1292,1477,1235,6809,1062,1805,889,1843,1197,1109,2522,1548,2100,1121,1698,1456,1392,1254,1192,1422,1008,1768,1036,1504,1454,3393,1625,1454,3505,1719,1534,1842,1414,3131,2915,1466,1223,1260,1297,1966,901,1667,2362,1125,1071,1219,1550,860,1295,2056,2231,982,1968,1121
repeat block 9216 1454 3131 0
4763,5195,5663,3622,3881,3871,4859,5199,3748,3901,6030,4289,3837,4536,6391,4482,4298,4443,5186,5751,5943,6907,4600,4818,5716,4776,4650,4903,4539,4380,4069,4215,5008,4578,4462,5590,3958,4906,6404,5009,5058,5962,4917,4441,7356,8079,5473,5626,6528,5826,8875,6875,11852,6806,5937,3840,3907,3425,7556,4166
dense full 2016000 4903 7556 0
5772,8565,4440,4653,5121,4773,4192,5289,4815,5828,4285,3630,6321,5934,5806,4821,6109,4285,4059,3862,7774,5140,8048,4889,4267,5345,5911,7951,4586,5200,4375,4059,3944,3757,6208,3795,9959,7113,3717,6086,4604,7160,5495,6007,6536,5054,4530,5370,6399,8343,4731,7500,6724,8189,6228,5084,5575,6163,4878,4999
dense page 2016000 5200 8189 0
6268,5081,6276,4291,4871,8269,8016,8849,76199,23831,6145,5002,6077,4490,6429,4520,5857,4837,5901,4466,4478,6198,7601,4908,4049,8540,5970,4084,5315,4242,4865,4851,6146,5204,4202,6470,3784,4436,4586,5792,5645,13671,6008,6024,4840,4846,7141,8060,5086,4808,4389,3886,3533,3970,5082,15381,11046,4114,5121,12405
dense block 2016000 5121 13671 0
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
1322,1277,9691,1719,833,785,889,1562,875,5671,1467,861,2096,750,798,688,778,1066,819,1332,847,1509,983,1500,762,4362,944,2633,1365,1031,1338,2136,1010,1043,741,890,1183,2281,762,1157,2016,1301,1305,1451,1013,875,2222,1127,1031,885,1134,1174,1098,3988,856,844,1133,1642,1263,744
local block 147456 1127 3988 0
1774,2348,2308,2445,2019,1633,1663,1742,2121,1765,2041,1547,2724,2130,2246,2575,1373,2143,2424,1784,2372,2135,2196,1889,1982,2691,2287,4234,3578,2658,1791,4043,3917,1390,3453,1527,1207,1340,1510,1407,1607,1275,1418,1563,1444,1562,1521,1625,2042,1763,1438,1688,5386,1513,1484,1653,2231,1603,1646,1214
local page 589824 1774 3917 0
2631,3297,4257,3101,6565,2889,3038,2644,2581,3443,3817,12866,3266,3818,2797,2725,3380,4262,13120,5804,4872,6717,8871,3201,5765,3861,3874,2738,4687,2372,2637,3591,2832,2352,3127,3633,4326,4659,4591,3005,3922,2451,4074,5005,3816,4028,3282,2936,2571,2407,2626,2452,2714,3500,2688,3631,3349,2584,2895,2586
local full 2016000 3297 6717 0
2389,2623,2760,3046,3233,2836,3430,2924,2603,3278,2712,2739,2640,3221,2851,2641,2956,3431,2800,3798,3171,4229,4184,2905,3572,3135,3405,2865,2752,3449,3494,3569,3218,4669,4497,14129,4669,3453,2423,2456,4507,4504,2496,3496,2558,2425,2996,3748,3196,3608,3446,2477,2392,2703,2971,3439,3652,3452,2775,2554
scatter block 1880064 3135 4507 0
2619,4351,3058,2780,3003,2975,3445,3771,3343,4362,4412,4159,2722,3249,4887,3964,5868,4733,4137,3494,2660,3776,2749,3451,3404,2659,2878,3011,3605,3301,3237,3013,2736,3076,2751,2683,4347,5229,3458,3369,3154,3093,3715,4852,3221,5807,3032,2868,3930,3093,3106,3218,3410,6870,3244,6694,2857,4530,2618,3632
scatter page 2016000 3301 5807 0
2770,3540,4295,3553,2867,3457,3930,3384,4478,5090,4322,2994,3413,4962,3369,3413,3301,3172,2591,3440,3022,3839,4563,3157,2690,3018,4226,3083,2902,3456,3749,4204,3940,3741,2688,4895,4172,2814,2912,2638,7681,2971,2709,2940,2699,3003,2851,3517,3698,3076,2799,2646,3273,4765,2897,4580,3815,2847,4792,3562
scatter full 2016000 3384 4895 0
2044,1072,978,1192,921,897,918,1116,2265,1164,1041,1025,2377,831,1087,893,850,1094,1267,1349,1196,947,791,814,1139,997,943,821,1435,1274,1000,1524,1251,913,1215,1203,1112,868,957,843,882,1102,1069,1062,965,824,1562,1156,1368,2050,901,1305,851,996,925,861,949,1552,1095,1160
repeat block 9216 1062 2044 0
1455,2670,1143,1754,1288,1750,1022,1098,1282,1103,2250,1289,1029,1406,1737,1033,1403,2127,1157,1863,1757,1338,1345,1567,1593,3070,2359,2288,1457,7483,1196,2779,2152,1551,1589,1057,1326,1098,1163,1132,1122,1438,3238,1380,1323,1052,4035,1868,1728,1268,1200,1234,1603,1183,1097,4982,3385,1657,1478,1153
repeat page 294912 1406 3385 0
3990,3354,2823,3946,3232,2965,3451,3096,2583,2549,3143,2406,2734,2569,2228,2995,2850,3328,2813,2880,2596,2901,5260,4450,2931,2403,3095,2907,2782,4451,7423,5356,5055,2421,3087,2654,2541,2485,3153,5962,2692,2330,3581,2559,2617,5336,4366,3031,3181,3181,2990,4565,2275,2505,3547,4265,3046,3227,3572,3199
repeat full 2016000 3031 5336 0
30638,4196,5920,4571,4036,8524,5478,6098,19582,7088,5545,4244,7954,7086,3839,4770,6988,7175,21919,5684,6509,4711,4094,4017,4690,4800,4237,4172,5425,4774,3858,4514,4272,4712,4135,4148,5031,4643,4001,4232,5343,3806,3808,4622,3688,3774,4665,3919,4740,4197,6602,3459,3895,4185,3650,4904,8931,3549,5547,4780
dense block 2016000 4665 8931 0
5496,3964,4570,7173,6044,5355,8112,5927,5126,6600,6602,4141,7154,5962,3410,3472,3411,3375,3689,4397,4099,4982,4346,4675,5278,4783,4576,5804,4318,5734,6407,4908,44470,5019,5492,5729,4115,4242,4256,4433,4643,6434,5412,10454,4101,5847,4895,5668,5881,4000,5583,4129,7807,8558,3480,4828,6990,6915,7518,4556
dense page 2016000 5019 8112 0
4588,4216,5343,3579,5817,4182,4097,9104,5305,5292,6220,4580,7907,8433,5418,4988,13720,10138,5226,14074,16827,24023,8571,15267,6116,4528,7273,7058,4377,5064,13783,4666,6558,3786,4495,4107,35010,4059,25665,6121,7070,3945,4514,4221,3763,4234,3877,4076,7560,4450,4027,7000,3663,6562,3716,5742,4590,4783,5189,19528
dense full 2016000 5226 19528 0
*/
