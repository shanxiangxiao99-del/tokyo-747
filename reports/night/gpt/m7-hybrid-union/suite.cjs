if(process.argv.includes('--v1')){
const both=process.argv.includes('--both')
const gate=true
// M4 + M7 | node run.cjs game/bldg.js game/city.js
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
const bits=new Uint32Array(N/32)
function bitmap(input,starts,ends){
 bits.fill(0)
 for(const v of input){
  const l=v>>>16,r=(v&65535)-1,a=l>>>5,b=r>>>5
  const x=-1<<(l&31),y=0xffffffff>>>(31-(r&31))
  if(a===b)bits[a]|=x&y
  else {bits[a]|=x;bits[b]|=y;if(b>a+1)bits.fill(0xffffffff,a+1,b)}
 }
 let prev=0,n=0
 for(let j=0;j<bits.length;j++){
  const w=bits[j]
  let diff=w^((w<<1)|prev)
  prev=w>>>31
  while(diff){
   const bit=diff&-diff,i=j*32+31-Math.clz32(bit)
   if(w&bit){if(n===32)return 33;starts[n++]=i}
   else ends[n-1]=i
   diff^=bit
  }
 }
 if(prev)ends[n-1]=N
 return n
}

const starts=new Int32Array(33),ends=new Int32Array(33),work=new Uint32Array(8192)
function sorted(input,starts,ends){
 const a=work.subarray(0,input.length);a.set(input);a.sort()
 let n=0
 for(const v of a){
  const l=v>>>16,r=v&65535
  if(n&&ends[n-1]>=l)ends[n-1]=Math.max(ends[n-1],r)
  else{if(n===32)return 33;starts[n]=l;ends[n++]=r}
 }
 return n
}
function hybrid(input,starts,ends){
 if(input.length<=16)return sorted(input,starts,ends)
 let low=N,high=0
 bits.fill(0)
 for(const v of input){
  const l=v>>>16,r=(v&65535)-1,a=l>>>5,b=r>>>5
  if(l>=low&&r<high)continue
  if(r-l>=512){
   if(l<=high&&r+1>=low){low=Math.min(l,low);high=Math.max(r+1,high)}
   else if(r+1-l>high-low){low=l;high=r+1}
   if(low===0&&high===N){starts[0]=0;ends[0]=N;return 1}
  }
  const x=-1<<(l&31),y=0xffffffff>>>(31-(r&31))
  if(a===b)bits[a]|=x&y
  else {bits[a]|=x;bits[b]|=y;if(b>a+1)bits.fill(0xffffffff,a+1,b)}
 }
 let prev=0,n=0
 for(let j=0;j<bits.length;j++){
  const w=bits[j]
  let diff=w^((w<<1)|prev)
  prev=w>>>31
  while(diff){
   const bit=diff&-diff,i=j*32+31-Math.clz32(bit)
   if(w&bit){if(n===32)return 33;starts[n++]=i}
   else ends[n-1]=i
   diff^=bit
  }
 }
 if(prev)ends[n-1]=N
 return n
}

function result(fn,x){
 const n=fn(x,starts,ends)
 return n===33?null:Array.from(starts.slice(0,n),(a,i)=>[a,ends[i]])
}
function ref(x){
 const a=[]
 for(const v of Array.from(x).sort((a,b)=>a-b)){
  const l=v>>>16,r=v&65535,p=a.at(-1)
  if(p&&p[1]>=l)p[1]=Math.max(p[1],r)
  else a.push([l,r])
 }
 return a.length>32?null:a
}
function make(n,kind){
 const x=new Uint32Array(n)
 for(let i=0;i<n;i++){
  const l=Math.floor(rand()*N)
  let r=Math.min(N,l+1+Math.floor(rand()*64))
  if(kind==='wide')r=Math.min(N,l+8000)
  if(kind==='repeat')x[i]=4000*65536+52000
  else x[i]=l*65536+r
 }
 if(kind==='late'&&n)x[n-1]=N
 return x
}
const kinds=['small','repeat','wide','late'],list=[sorted,bitmap,hybrid]
for(let i=0;i<4800;i++){
 const x=make(i%257,kinds[i%4]),a=ref(x)
 for(const fn of list)assert.deepEqual(result(fn,x),a)
}
console.log('pass 4800')
let sum=0
for(const [kind,n] of [['small',1],['small',8],['small',16],['small',17],['small',32],['small',64],['small',72],['small',128],['small',256],['small',4608],['repeat',4608],['wide',4608],['late',4608]]){
 const xs=Array.from({length:16},()=>make(n,kind)),times={}
 for(const x of xs)for(const fn of list)assert.deepEqual(result(fn,x),ref(x))
 const reps=n>1000?32:1024
 for(let i=0;i<10;i++){
  for(const fn of i%2?list:[...list].reverse()){
   const t=performance.now()
   for(let j=0;j<reps;j++)sum+=fn(xs[j&15],starts,ends)
   const ns=Math.round(1e6*(performance.now()-t)/reps)
   if(i>=2)(times[fn.name]??=[]).push(ns)
  }
 }
 console.log(kind,n,JSON.stringify(times),list.map(fn=>times[fn.name].sort((a,b)=>a-b)[4]).join(','))
}
console.log('sum',sum)

}else{
const both=process.argv.includes('--both')
const gate=true
// M4 + M7 | node run.cjs game/bldg.js game/city.js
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
const bits=new Uint32Array(N/32)
function bitmap(input,starts,ends){
 bits.fill(0)
 for(const v of input){
  const l=v>>>16,r=(v&65535)-1,a=l>>>5,b=r>>>5
  const x=-1<<(l&31),y=0xffffffff>>>(31-(r&31))
  if(a===b)bits[a]|=x&y
  else {bits[a]|=x;bits[b]|=y;if(b>a+1)bits.fill(0xffffffff,a+1,b)}
 }
 let prev=0,n=0
 for(let j=0;j<bits.length;j++){
  const w=bits[j]
  let diff=w^((w<<1)|prev)
  prev=w>>>31
  while(diff){
   const bit=diff&-diff,i=j*32+31-Math.clz32(bit)
   if(w&bit){if(n===32)return 33;starts[n++]=i}
   else ends[n-1]=i
   diff^=bit
  }
 }
 if(prev)ends[n-1]=N
 return n
}

const starts=new Int32Array(33),ends=new Int32Array(33),work=new Uint32Array(8192)
function sorted(input,starts,ends){
 const a=work.subarray(0,input.length);a.set(input);a.sort()
 let n=0
 for(const v of a){
  const l=v>>>16,r=v&65535
  if(n&&ends[n-1]>=l)ends[n-1]=Math.max(ends[n-1],r)
  else{if(n===32)return 33;starts[n]=l;ends[n++]=r}
 }
 return n
}
function hybrid(input,starts,ends){
 if(input.length<=128)return sorted(input,starts,ends)
 let wide=false;for(let i=0;i<8;i++)if((input[i]&65535)-(input[i]>>>16)>512)wide=true
 if(!wide)return bitmap(input,starts,ends)
 let low=N,high=0
 bits.fill(0)
 for(const v of input){
  const l=v>>>16,r=(v&65535)-1,a=l>>>5,b=r>>>5
  if(l>=low&&r<high)continue
  if(r-l>=512){
   if(l<=high&&r+1>=low){low=Math.min(l,low);high=Math.max(r+1,high)}
   else if(r+1-l>high-low){low=l;high=r+1}
   if(low===0&&high===N){starts[0]=0;ends[0]=N;return 1}
  }
  const x=-1<<(l&31),y=0xffffffff>>>(31-(r&31))
  if(a===b)bits[a]|=x&y
  else {bits[a]|=x;bits[b]|=y;if(b>a+1)bits.fill(0xffffffff,a+1,b)}
 }
 let prev=0,n=0
 for(let j=0;j<bits.length;j++){
  const w=bits[j]
  let diff=w^((w<<1)|prev)
  prev=w>>>31
  while(diff){
   const bit=diff&-diff,i=j*32+31-Math.clz32(bit)
   if(w&bit){if(n===32)return 33;starts[n++]=i}
   else ends[n-1]=i
   diff^=bit
  }
 }
 if(prev)ends[n-1]=N
 return n
}

function result(fn,x){
 const n=fn(x,starts,ends)
 return n===33?null:Array.from(starts.slice(0,n),(a,i)=>[a,ends[i]])
}
function ref(x){
 const a=[]
 for(const v of Array.from(x).sort((a,b)=>a-b)){
  const l=v>>>16,r=v&65535,p=a.at(-1)
  if(p&&p[1]>=l)p[1]=Math.max(p[1],r)
  else a.push([l,r])
 }
 return a.length>32?null:a
}
function make(n,kind){
 const x=new Uint32Array(n)
 for(let i=0;i<n;i++){
  const l=Math.floor(rand()*N)
  let r=Math.min(N,l+1+Math.floor(rand()*64))
  if(kind==='wide')r=Math.min(N,l+8000)
  if(kind==='repeat')x[i]=4000*65536+52000
  else x[i]=l*65536+r
 }
 if(kind==='late'&&n)x[n-1]=N
 return x
}
const kinds=['small','repeat','wide','late'],list=[sorted,bitmap,hybrid]
for(let i=0;i<4800;i++){
 const x=make(i%257,kinds[i%4]),a=ref(x)
 for(const fn of list)assert.deepEqual(result(fn,x),a)
}
console.log('pass 4800')
let sum=0
for(const [kind,n] of [['small',1],['small',8],['small',16],['small',17],['small',32],['small',64],['small',72],['small',128],['small',256],['small',4608],['repeat',4608],['wide',4608],['late',4608]]){
 const xs=Array.from({length:16},()=>make(n,kind)),times={}
 for(const x of xs)for(const fn of list)assert.deepEqual(result(fn,x),ref(x))
 const reps=n>1000?32:1024
 for(let i=0;i<10;i++){
  for(const fn of i%2?list:[...list].reverse()){
   const t=performance.now()
   for(let j=0;j<reps;j++)sum+=fn(xs[j&15],starts,ends)
   const ns=Math.round(1e6*(performance.now()-t)/reps)
   if(i>=2)(times[fn.name]??=[]).push(ns)
  }
 }
 console.log(kind,n,JSON.stringify(times),list.map(fn=>times[fn.name].sort((a,b)=>a-b)[4]).join(','))
}
console.log('sum',sum)

}
/*
M7 Astra 辅M4 | 24.42 main 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d | 接 aef31cb
node reports/night/gpt/m7-hybrid-union/suite.cjs game/bldg.js game/city.js
加 --v1 为前版。日志前两轮为前版，后两轮为候选。末列固定为排序、位图、混合每批纳秒，8次取上中位。初稿曾与旧ref重名，已移除旧参考函数，另修正统计列顺序后重跑。每轮4800组相同种子与独立排序参考对照，另核对各计时输入，超过32段只对照回退判定。
第一版16条切换过早。候选128条以内排序，更多时前8条有跨度超过512的才记录长区间连续覆盖范围，否则普通位图。只跳过确实被包含的写入。末尾才来大区间可能错过优化。4608个重复区间位图334415/405020纳秒，候选26009/33551。随机长区间226869/284603降至56407/69180。late第二轮131156升至137903。阈值为本机合成选取，单独归并不代表游戏帧时间。基准共享8192项排序区供对照，候选单独仅需128项排序暂存及7000字节位图。未验证真实事件分布和GPU。无游戏补丁。
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
pass 4800
small 1 {"hybrid":[81,91,67,115,317,80,72,94],"bitmap":[3401,2969,2982,3099,2550,2796,2369,2196],"sorted":[246,139,97,68,72,77,82,67]} 82,2969,91
small 8 {"hybrid":[164,119,111,126,118,459,116,125],"bitmap":[2620,2470,2977,3331,3275,2464,2323,2390],"sorted":[123,109,126,108,139,142,203,266]} 139,2620,125
small 16 {"hybrid":[225,359,198,240,199,257,280,212],"bitmap":[3041,2786,2700,3520,4207,3307,3738,2927],"sorted":[323,198,306,233,514,387,203,373]} 323,3307,240
small 17 {"hybrid":[2347,2453,6386,7744,6391,3763,4277,3148],"bitmap":[2722,2486,5666,4579,4199,4532,3874,10543],"sorted":[486,220,361,331,396,698,377,330]} 377,4532,4277
small 32 {"hybrid":[2632,2581,3780,2900,3071,4081,2759,3081],"bitmap":[3301,2796,4371,3786,3450,3913,3471,5709],"sorted":[731,545,610,895,403,408,472,368]} 545,3786,3071
small 64 {"hybrid":[2229,2835,2260,2338,2144,2324,2233,3295],"bitmap":[2477,2512,2495,2189,2565,2373,2280,2131],"sorted":[596,859,631,531,1084,604,561,578]} 604,2477,2324
small 72 {"hybrid":[2963,2829,2446,2597,1985,2707,2469,2198],"bitmap":[2430,2680,3335,2314,2214,2035,3814,2375],"sorted":[620,706,620,778,764,587,660,717]} 706,2430,2597
small 128 {"hybrid":[4529,3673,3542,2828,2643,3047,4052,3118],"bitmap":[7317,7976,2938,3742,2946,2708,2790,4504],"sorted":[1398,1042,1541,1351,1496,989,1145,1036]} 1351,3742,3542
small 256 {"hybrid":[6322,10786,5034,8633,8949,9045,5602,8224],"bitmap":[4927,11510,5401,7466,4887,5010,6901,4839],"sorted":[8804,9635,8755,7816,8288,7412,7241,10002]} 8755,5401,8633
small 4608 {"hybrid":[179996,131853,274421,119870,121975,222225,148568,191648],"bitmap":[146215,119004,136241,177145,125288,140598,144726,177496],"sorted":[358343,301612,303608,315225,370210,326897,304797,329867]} 326897,144726,179996
repeat 4608 {"hybrid":[23923,27485,29559,29944,29218,24348,26476,31959],"bitmap":[368439,437731,415445,359528,394002,344320,372339,344839],"sorted":[93184,66471,77607,86168,185772,53148,56489,88032]} 86168,372339,29218
wide 4608 {"hybrid":[50806,108594,65392,135496,67317,49855,63665,59627],"bitmap":[229037,265173,220334,436812,635620,308784,324344,293714],"sorted":[338166,363182,382940,265772,392948,444712,266171,522454]} 382940,308784,65392
late 4608 {"hybrid":[115512,154815,249558,140752,140228,143287,130350,119636],"bitmap":[122473,149526,146930,204265,126564,127571,134676,109369],"sorted":[314445,347532,458551,568137,309511,344448,411726,325862]} 347532,134676,140752
sum 6332160
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
pass 4800
small 1 {"hybrid":[117,119,467,152,212,81,71,78],"bitmap":[3890,3351,5020,4254,3867,3084,2218,4693],"sorted":[213,113,77,68,99,158,78,73]} 99,3890,119
small 8 {"hybrid":[141,487,963,232,198,122,122,156],"bitmap":[2496,3254,3070,2381,2321,2529,2915,3693],"sorted":[126,111,410,233,116,129,125,146]} 129,2915,198
small 16 {"hybrid":[208,251,201,210,237,212,358,301],"bitmap":[17575,17496,3772,2970,3972,3074,2968,2461],"sorted":[34588,506,213,208,236,703,205,191]} 236,3772,237
small 17 {"hybrid":[2848,3926,3973,3007,2457,1952,1865,2770],"bitmap":[5335,3053,3135,4760,3953,2697,2589,2824],"sorted":[218,202,582,196,243,193,213,202]} 213,3135,2848
small 32 {"hybrid":[3228,7345,3423,4550,2963,4248,4365,3716],"bitmap":[3256,2904,5145,3874,4277,3866,3696,4256],"sorted":[2244,338,409,335,1550,503,491,655]} 503,3874,4248
small 64 {"hybrid":[4020,3761,2912,2232,2266,2565,2159,3755],"bitmap":[3396,2290,3740,2450,2872,2741,2464,3941],"sorted":[848,529,652,709,889,597,936,1999]} 848,2872,2912
small 72 {"hybrid":[3358,2265,2627,3533,3900,3028,4074,3037],"bitmap":[2876,2447,2391,2862,4320,4184,3205,2620],"sorted":[660,712,684,754,821,1310,653,594]} 712,2876,3358
small 128 {"hybrid":[2778,4371,2931,3809,2618,5269,2926,3035],"bitmap":[3850,4014,3815,4191,3154,4953,3212,2587],"sorted":[1566,1290,3306,1496,3494,1173,1916,951]} 1566,3850,3035
small 256 {"hybrid":[6186,5326,5880,9067,6463,11404,18100,11165],"bitmap":[7841,4932,5206,7230,9964,5844,10001,10605],"sorted":[12007,10165,7358,6275,18123,13265,18074,18837]} 13265,7841,9067
small 4608 {"hybrid":[249716,248447,184789,442400,226543,199911,246982,281599],"bitmap":[267407,165096,289670,344284,295295,211770,234307,241539],"sorted":[438967,535111,491713,458786,491790,457358,531511,490670]} 491713,267407,248447
repeat 4608 {"hybrid":[27549,33832,42091,29277,26074,81742,25606,47086],"bitmap":[345983,334669,350939,354699,364449,505423,660850,362539],"sorted":[71594,58673,68744,62357,68423,53886,82085,80850]} 68744,362539,33832
wide 4608 {"hybrid":[74953,53535,63261,61871,56651,65684,58333,59598],"bitmap":[248108,322384,296826,289702,225445,210767,226664,237572],"sorted":[297103,346801,308563,281982,316293,312227,394343,321931]} 316293,248108,61871
late 4608 {"hybrid":[122716,127424,123439,129928,118352,137810,130240,125674],"bitmap":[122732,166549,126351,154900,118919,159222,151978,143645],"sorted":[293401,276076,314694,339434,270641,284587,291188,425447]} 293401,151978,127424
sum 6332160
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
pass 4800
small 1 {"hybrid":[89,85,499,86,72,491,94,144],"bitmap":[1914,2356,4523,2454,2074,2128,4459,5494],"sorted":[87,151,96,66,76,66,120,112]} 96,2454,94
small 8 {"hybrid":[122,149,124,129,109,174,115,421],"bitmap":[2955,5556,3165,2250,2121,2999,3955,3632],"sorted":[130,355,156,122,131,120,2197,123]} 131,3165,129
small 16 {"hybrid":[506,221,213,1380,318,203,225,487],"bitmap":[2399,2411,2334,4730,2950,3397,2655,2607],"sorted":[222,196,197,231,207,216,246,178]} 216,2655,318
small 17 {"hybrid":[196,220,182,1898,203,285,201,200],"bitmap":[2452,3147,3636,2571,4243,4006,2566,2488],"sorted":[507,274,231,189,213,228,197,195]} 228,3147,203
small 32 {"hybrid":[438,633,2072,402,564,434,366,366],"bitmap":[2942,2838,3292,3000,2871,2808,3694,5119],"sorted":[347,377,356,472,350,363,391,584]} 377,3000,438
small 64 {"hybrid":[524,546,519,654,582,524,636,1183],"bitmap":[2486,2186,2092,3866,2347,2180,4583,2614],"sorted":[527,789,515,539,552,514,761,705]} 552,2486,582
small 72 {"hybrid":[580,6559,563,964,652,763,716,811],"bitmap":[2393,3044,4566,2527,2863,2384,4317,3371],"sorted":[572,725,679,1567,1623,605,646,619]} 679,3044,763
small 128 {"hybrid":[1388,1231,2646,1343,1082,1406,1084,1330],"bitmap":[3520,4929,4360,3765,2743,4533,2716,5753],"sorted":[1268,1183,1238,964,1153,1521,1149,1168]} 1183,4360,1343
small 256 {"hybrid":[5475,4872,5351,8720,10068,5098,5697,4381],"bitmap":[4655,6085,5738,5521,5704,4595,4092,6273],"sorted":[11017,8732,7304,10822,11007,8870,8993,6183]} 8993,5704,5475
small 4608 {"hybrid":[123063,131504,161307,109733,120090,108348,113629,147993],"bitmap":[108419,138163,115994,121125,140165,138194,120727,154231],"sorted":[233592,369861,321315,253304,350045,268107,266379,279915]} 279915,138163,123063
repeat 4608 {"hybrid":[30406,25399,24281,29137,25856,26009,25317,28541],"bitmap":[348913,315109,334415,315564,332873,312766,343123,353378],"sorted":[54919,52152,52885,72907,53962,63224,56503,94439]} 56503,334415,26009
wide 4608 {"hybrid":[62544,61280,54221,65425,51360,47020,48552,56407],"bitmap":[208782,198746,201270,226869,204079,268498,267276,239621],"sorted":[273013,284113,262826,253836,275483,344126,346974,321283]} 284113,226869,56407
late 4608 {"hybrid":[124342,130353,138069,153147,117855,154595,119132,109999],"bitmap":[148983,144547,115488,128454,191871,125050,111830,134779],"sorted":[284340,291575,315402,363014,288827,279810,271003,257040]} 288827,134779,130353
sum 6332160
v24.24.0 linux x64
0.4999999701976776 0.4999999701976776 1
0.4999999925494194 0.5 2
0.5 0.5 2
0.5000000149011612 0.5 2
0.5000000596046448 0.5000000596046448 1
pass 4800
small 1 {"hybrid":[100,110,59,103,67,69,63,215],"bitmap":[3401,2958,2730,2673,2246,2301,3676,3507],"sorted":[90,119,77,70,216,148,584,70]} 119,2958,100
small 8 {"hybrid":[110,139,212,194,120,119,186,120],"bitmap":[2434,2628,4927,2732,3880,2846,2295,2324],"sorted":[124,537,495,117,333,223,645,235]} 333,2732,139
small 16 {"hybrid":[304,242,193,579,214,200,199,272],"bitmap":[3026,2991,3113,2922,2654,2438,2542,2641],"sorted":[320,679,206,227,207,445,235,257]} 257,2922,242
small 17 {"hybrid":[308,510,290,193,187,947,194,470],"bitmap":[2938,2645,3593,2455,2437,3063,2372,3185],"sorted":[207,224,310,189,277,386,197,526]} 277,2938,308
small 32 {"hybrid":[699,552,357,424,762,451,1120,368],"bitmap":[4185,3813,4586,3505,3907,3165,3062,5413],"sorted":[1005,511,401,442,873,677,397,480]} 511,3907,552
small 64 {"hybrid":[626,913,540,555,633,540,614,593],"bitmap":[2448,2229,3051,2567,2840,2631,2528,3795],"sorted":[992,545,562,564,592,848,539,1049]} 592,2631,614
small 72 {"hybrid":[877,643,743,672,1238,737,631,675],"bitmap":[2924,3737,4183,3496,3594,2718,2725,2407],"sorted":[1724,1041,1595,1093,631,1313,764,584]} 1093,3496,737
small 128 {"hybrid":[1260,1578,2149,1306,1638,2369,1133,2940],"bitmap":[3322,2840,3044,3433,4362,2987,4785,3337],"sorted":[1251,1060,1095,1417,1519,1442,2233,1305]} 1417,3337,1638
small 256 {"hybrid":[6051,5530,6144,7679,5675,5270,9264,5499],"bitmap":[5816,7878,5203,6070,6343,5821,6143,6667],"sorted":[8310,9722,7741,9079,9606,9048,11285,10011]} 9606,6143,6051
small 4608 {"hybrid":[148919,119821,170795,111722,131718,129313,141786,157016],"bitmap":[131324,199299,192959,110633,162640,140380,153088,151288],"sorted":[302832,447600,308999,306131,291714,282305,416073,248531]} 306131,153088,141786
repeat 4608 {"hybrid":[33551,33617,24435,29073,25597,27222,46292,43652],"bitmap":[435231,670168,393428,454860,375287,351386,365847,405020],"sorted":[60437,97796,93728,72223,74582,73381,54605,98871]} 74582,405020,33551
wide 4608 {"hybrid":[47809,132035,67643,115553,185963,55648,53908,69180],"bitmap":[285342,371775,357044,264237,284603,272198,272278,222825],"sorted":[315922,327845,360809,394249,379071,308085,410944,369049]} 369049,284603,69180
late 4608 {"hybrid":[122096,140459,148333,133750,137903,129296,120917,139569],"bitmap":[115160,142042,130016,133085,122622,119621,131156,227819],"sorted":[304943,312403,387641,313713,291627,299895,271943,322845]} 312403,131156,137903
sum 6332160
*/
