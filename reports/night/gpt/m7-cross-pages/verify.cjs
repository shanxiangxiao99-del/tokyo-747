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
 function step(reset,refresh=false,blocks=null,staticBits=null){
  const t0=performance.now()
  dirty.fill(reset?1:0)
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
const born=Function('put','n','B','u','y','v','su','sy','sv','ty','crack',src.split('\n').slice(311,324).join('\n'))
const views=S.map(a=>new Float32Array(a.buffer))
function put(k,n,...vals){views['ABCDPQ'.indexOf(k[1])].set(vals,n*4)}
const mask=new Uint32Array(N/32)
for(const shape of ['local','spread','alternate']){
 let expected
 for(const mode of (process.argv.includes('--reverse')?['pages','full','direct']:['direct','full','pages'])){
  for(const a of S)a.fill(0)
  for(const i of all){D.fill(1,i*4,i*4+3);B[i*4+3]=[0,1,.5][i%3]}
  dyn.fill(0)
  const a=model(8192,8,4096,'slack',mode)
  a.step(true);a.present(0,reference(),true)
  const base=a.stats.bytes,times=[]
  let failure=''
  for(let f=1;f<=48;f++){
   mask.fill(0)
   const wide=shape==='spread'||(shape==='alternate'&&f%4===0)
   for(let j=0;j<3000;j++){
    const i=wide?all[(j*13+f)%all.length]:all[(f%6)*6144+5500+j]
    const old=B[i*4+3]
    D[i*4]=0
    born(put,i,{x:f,z:i,w:5,d:6,h:7,a:0,sd:f,st:old===0?1:old===1?.5:0,fh:3,c:1,s:0,y0:4,brk:0,burn:0},f,0,0,1,1,1,4,n=>views[6][n]=f)
    mask[i>>>5]|=1<<(i&31)
   }
   for(let j=0;j<dyn.length;j++){
    const i=dyn[j]=all[(17*j+f)%all.length]
    views[4][i*4+1]=f
   }
   try{
    const t=performance.now()
    a.step(false,false,null,mask)
    if(f>8)times.push(Math.round((performance.now()-t)*1000))
    a.present(f,reference(),f%8===0)
   }catch(e){if(mode!=='direct')throw e;failure=e.message;break}
  }
  console.log(times.join(','))
  times.sort((x,y)=>x-y)
  const bytes=a.stats.bytes-base
  console.log(shape,mode,failure||'ok',a.stats.bad,bytes,times[19],times[37])
  if(mode==='direct'){assert(failure||a.stats.bad);continue}
  assert.equal(a.stats.bad,0)
  if(expected===undefined)expected=bytes
  else assert.equal(bytes,expected)
 }
}
/*
M7/M4 Astra 供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。接本人 2663531。基线根目录运行
node reports/night/gpt/m7-cross-pages/verify.cjs game/bldg.js game/city.js game/fall.js
追加 --reverse 反序。raw 为预跑，partial 为首次反序错误（比较器假定 full 先跑，60638584 对 undefined），改为首个正确模式建立对照后重跑 normal 和 reverse。
56000槽四分之一隐藏，piece 写入片段配模拟出生，3000件循环跨类含0.5双归属，另2800动态写入可重叠，延迟显示每8步全查。direct 仅记属性首步顺序失败。pages 用位图非空字定位8192槽页，两网格共同重排，超过四页退全扫。局部跨两页、散写、每四步一次散写。每组48步，前8步不计时。行列为分布、策略、状态、页属性错误、累计模拟上传字节、step中位和P95微秒。上行为逐步计时，不含出生、登记、提交或GPU。正式两轮有效策略576步顺序与属性一致，模拟总上传量按场景相同。局部中位下降，交替尾耗时不稳，散写预跑有回退。未覆盖单独删除未登记或实际游戏帧。无游戏补丁。
raw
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

local direct order 0 146916 undefined undefined
3301,2423,1430,2581,1711,2957,2532,3650,1434,1499,1205,1562,2820,1344,1446,2865,2297,1522,2290,2137,1702,1738,2475,2834,1781,2428,2422,3238,2237,2454,4278,1605,1355,1254,1890,2596,1580,2192,1359,2927
local full ok 0 60638584 2192 3301
3044,3163,3374,3372,1125,1157,1331,1023,1028,1288,930,927,1640,1225,994,1308,1607,1034,1161,1153,2685,1169,1017,1361,1056,2177,2108,1113,1440,1106,2182,10466,1070,2577,1493,1012,2802,1383,1062,1003
local pages ok 0 60638584 1225 3372

spread direct order 0 353576 undefined undefined
7081,7242,5807,4863,5025,9982,4360,2643,5038,6185,2762,3503,2982,3945,3026,5387,3583,4916,4512,4629,3511,3338,3127,3547,4368,4278,3530,3733,2928,3841,3237,2688,4117,4469,4485,4701,4756,5676,3383,3199
spread full ok 0 108633400 4117 7081
4541,5263,3952,3629,4364,2985,11978,4465,2947,5786,6017,3308,3490,4175,5697,5027,5945,2646,2766,5424,6072,4356,4818,6254,3670,2908,4244,4425,4913,3289,4818,4840,3430,2559,5872,2560,3207,5588,4312,2745
spread pages ok 0 108633400 4356 6072

alternate direct order 0 146916 undefined undefined
2013,2341,1696,3255,1724,2462,3987,5596,2118,1639,3877,4030,2754,3177,2974,4311,1869,2513,2992,4672,1597,2908,1504,3313,2811,4205,3186,3854,1884,2270,1645,4940,2251,2206,2081,3995,2058,2618,1479,3886
alternate full ok 0 89410892 2618 4672
2916,1919,2072,3458,1017,1182,1562,4463,1038,1109,2995,4390,1139,1779,3167,4748,1734,1919,1269,2989,1420,1032,1863,5842,1664,1141,1009,3185,2279,1331,1094,5790,1560,1144,1792,4501,1545,1335,1063,3070
alternate pages ok 0 89410892 1734 4748
partial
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
1183,1260,1832,1793,8432,1201,1051,808,1630,777,969,1056,824,900,927,837,2734,3515,1021,3131,1095,974,1588,928,2266,3103,871,868,835,1044,1137,893,1553,2881,952,1210,1030,1316,772,2868
local pages ok 0 60638584 1056 3131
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

local direct order 0 146916 undefined undefined
3444,2892,4411,3680,4897,3776,3966,3735,3392,3226,3468,1472,2788,1368,2554,2389,3425,4157,1472,3880,2264,4841,1675,3657,1932,3297,2869,1274,2224,1483,1477,3527,1514,2128,2812,3185,2847,2249,1481,1790
local full ok 0 60638584 2847 4411
1604,1331,2441,2347,1897,4317,1592,5605,1165,5400,1185,4138,1575,1197,3896,1253,2483,1005,2107,1447,901,3040,2982,2861,3034,1605,1573,2236,972,2069,1101,3721,2447,966,2089,2708,2643,1149,1295,1526
local pages ok 0 60638584 1897 4317

spread direct order 0 353576 undefined undefined
6822,6419,5723,6786,4557,5142,9600,5474,9424,12803,7758,7501,13368,8422,4663,4904,8845,4397,4399,5905,8527,6727,6932,9865,6802,5661,9013,6694,7160,5142,9653,6115,2958,3576,5844,5380,7691,10925,6759,4689
spread full ok 0 108633400 6727 10925
8708,5859,7390,7342,10882,7088,5579,6685,2921,8291,5960,3725,4068,3138,4665,4311,4547,3364,4219,3775,3155,2946,4128,4401,3336,10421,3343,3750,5164,4515,4181,4780,3127,5063,4339,6025,5351,5173,4901,4270
spread pages ok 0 108633400 4515 8708

alternate direct order 0 146916 undefined undefined
2213,2261,1852,6766,2735,3754,1699,4468,1492,2469,2056,4482,2721,2105,2687,3299,2943,2757,2358,7465,2070,3426,3353,3665,2347,2541,3711,4786,1835,1795,2073,5893,1917,3490,2545,5652,3707,1656,1584,4933
alternate full ok 0 89410892 2687 5893
4252,2711,2482,4104,1288,2513,1154,4139,1194,2217,1083,3863,3155,1327,1939,4650,1123,1081,1271,4956,2802,1933,3379,3751,1328,961,1652,5664,5414,1078,1475,7034,3045,2240,1468,4006,1405,2136,1181,5163
alternate pages ok 0 89410892 2217 5414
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
5122,1495,1120,3586,1114,3478,1175,1530,3206,2773,840,881,2586,1258,919,730,2140,2761,1765,850,920,1746,1056,893,1149,3185,2961,739,1611,1556,831,1477,847,1197,1025,1167,897,882,744,1184
local pages ok 0 60638584 1175 3478
6258,1432,3999,1527,1582,1732,1364,1972,1259,1629,3932,1554,4158,1439,3955,4694,3458,1560,1595,3508,2585,2095,3063,1436,1363,1484,1626,2391,1917,2496,1579,3767,2757,2283,2880,1687,2242,2352,2727,1757
local full ok 0 60638584 1972 4158

local direct order 0 146916 undefined undefined
7297,5411,6324,2820,6279,2800,3652,6266,4444,3021,4986,2643,4137,6385,3762,3823,3099,5455,4135,4649,2870,5251,4754,3304,3307,3711,5358,5375,4909,4695,4242,3733,3928,4592,2921,2709,5556,2976,4197,4090
spread pages ok 0 108633400 4137 6324
5220,5953,3376,6023,6185,5450,4250,3200,3773,5818,6360,5346,4038,3995,3766,6745,7469,5230,4501,4745,4602,3142,5819,5698,2979,8476,3776,5101,2977,2589,4069,4597,4242,7474,5479,3536,4265,4618,4037,2770
spread full ok 0 108633400 4597 7469

spread direct order 0 353576 undefined undefined
7186,5673,3908,7253,1318,2363,1780,4115,1071,1567,1208,4994,1926,1356,4265,4986,1719,1455,3421,4752,2746,1389,1165,2996,1143,2340,1050,6494,1180,1251,1071,3296,2995,1880,1391,4597,2981,3611,1304,3925
alternate pages ok 0 89410892 2340 6494
2705,2343,1604,3031,2808,2435,2558,4706,1862,3079,2671,5982,1843,5726,2567,5711,1851,4132,1570,5531,1811,3611,2793,4548,1919,2652,1677,5643,5196,2180,1903,4557,1293,1688,3820,5485,4423,1741,1635,3870
alternate full ok 0 89410892 2671 5711

alternate direct order 0 146916 undefined undefined
*/
