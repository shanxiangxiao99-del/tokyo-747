const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto')
const s=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const pop=cut('    while (ra !== rb2)','    return -1;\n  };\n  const roomLeft')
const push=cut('    RQ[rb2] = n;', '    const o = n * 3,\n      F = Bd.where')
assert(pop.length&&push.length&&push.length<100)
// Compare against immediate first-occurrence retention at exactly 4N.
function incremental(n){
 assert(n<=65536)
 const a=new Uint16Array(6*n),seen=new Uint8Array(n)
 let h=0,t=0,r=0,w=0,end=0,clear=n,peak=0,cycles=0,reads=0,maxLive=0,popReads=0
 function pump(){
  let work=0
  if(r<end){
   while(work<4&&r<end){
    const id=a[r++%a.length];work++;reads++
    if(!seen[id]){seen[id]=1;a[w++%a.length]=id}
   }
  }
  if(r===end&&clear<n){
   for(let j=0;j<2&&clear<n;j++){seen[clear++]=0;work++}
  }
  if(end&&h===w&&r===end){h=end;end=r=w=0}
  peak=Math.max(peak,work)
 }
 function add(id){
  pump()
  // Once the scan ends, close the hole by copying pending entries forward.
  // Keep original absolute offsets until the pending suffix is caught up.
  if(end&&r===end){
   for(let i=0;i<4&&end<t;i++)a[w++%a.length]=a[end++%a.length]
   r=end
   if(end===t){t=w;end=w=r=0}
  }
  assert(t-h<a.length)
  a[t++%a.length]=id
  maxLive=Math.max(maxLive,t-h)
  if(!end&&t-h===4*n){
   assert.equal(clear,n)
   r=w=h;end=t;clear=0;cycles++
  }
 }
 function shift(){
  if(end&&h===w){
   while(r<end){
    popReads++;const i=a[r++%a.length]
    if(!seen[i]){seen[i]=1;return i}
   }
   h=end;end=r=w=0
  }
  return h<t?a[h++%a.length]:-1
 }
 return {add,shift,stats:()=>({cycles,popReads,peakPump:peak,reads,maxLive,bytes:a.byteLength+seen.byteLength})}
}
function run(n,mode){
 const q=incremental(n),list=[],live=new Uint8Array(n),locked=new Uint8Array(n)
 let head=0,seed=747,checks=0
 function take(){
  for(;;){
   const x=head<list.length?list[head++]:-1
   assert.equal(q.shift(),x);checks++
   if(x<0)return
   if(live[x]&&!locked[x]){live[x]=0;return}
  }
 }
 for(let j=0;j<32*n;j++){
  const v=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)
  const id=mode===0?j%n:(v>>>8)%n
  live[id]=1;list.push(id);q.add(id)
  if(list.length-head===4*n){
   const keep=new Set(list.slice(head));list.length=head=0
   for(const k of keep)list.push(k)
  }
  if(mode){
   locked[(v>>>10)%n]=j%11===0?1:0
   if(j%97===0)take()
   if(mode===2&&j%(6*n)===5*n-5)for(let i=0;i<n;i++)take()
  }
 }
 while(head<list.length)take()
 take()
 assert(q.stats().cycles>0);console.log(n,mode,checks,JSON.stringify(q.stats()))
}
console.log(process.version)
for(const n of [16,128,6000,15000,56000,65536])for(let m=0;m<3;m++)run(n,m)
for(const n of [6000,15000,56000]){
 const q=incremental(n)
 for(let k=0;k<4*n;k++)q.add(1)
 assert.equal(q.shift(),1)
 assert.equal(q.shift(),-1)
 assert.equal(q.stats().popReads,4*n)
 console.log('immediate drain',n,q.stats().popReads)
}
/*
M7 回收环分批清理实验，供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，接 90c5dd7。
基线根目录 node reports/night/gpt/m7-incremental/verify.cjs game/bldg.js
独立包替换脚本路径。仅对源码做版本与入口核查，实际运行独立模型。参照策略为满4N立即保留每个编号首次出现，含过期记录，与旧版按静止状态过滤不同。未验证游戏结果等价。
每次入队最多扫描4项、清2个标记、搬4个后续条目。peakPump 仅含前两部分。6N个16位编号加N字节标志，极致728000字节，对照原环896000。六档三模式各32N次入队，循环、混合锁定取件、混合突发取件。首版混合输入部分未触发压实，调整取件频率与锁定分布并断言每组触发。18组逐条与即时模型相同。输出列为容量、模式、对照次数与统计。
反例为4N次重复同一编号后立即取空，三档均把整环扫描转到出队，极致两次取件共224000项。没有消除长帧风险，暂不推荐集成。未测真实耗时、分裂预约回滚、真实重复率或GPU。下一步评估限额出队对槽位供应的影响。原始输出如下。
v24.24.0
16 0 34 {"cycles":10,"popReads":0,"peakPump":6,"reads":640,"maxLive":83,"bytes":208}
16 1 34 {"cycles":10,"popReads":24,"peakPump":6,"reads":616,"maxLive":83,"bytes":208}
16 2 231 {"cycles":6,"popReads":56,"peakPump":6,"reads":328,"maxLive":83,"bytes":208}
128 0 258 {"cycles":10,"popReads":0,"peakPump":6,"reads":5120,"maxLive":680,"bytes":1664}
128 1 254 {"cycles":10,"popReads":204,"peakPump":6,"reads":4916,"maxLive":678,"bytes":1664}
128 2 2239 {"cycles":5,"popReads":44,"peakPump":6,"reads":2516,"maxLive":678,"bytes":1664}
6000 0 12002 {"cycles":10,"popReads":0,"peakPump":6,"reads":240000,"maxLive":31998,"bytes":78000}
6000 1 11803 {"cycles":10,"popReads":9252,"peakPump":6,"reads":230748,"maxLive":31914,"bytes":78000}
6000 2 104511 {"cycles":5,"popReads":1088,"peakPump":6,"reads":118912,"maxLive":31912,"bytes":78000}
15000 0 30002 {"cycles":10,"popReads":0,"peakPump":6,"reads":600000,"maxLive":79998,"bytes":195000}
15000 1 29480 {"cycles":10,"popReads":23256,"peakPump":6,"reads":576744,"maxLive":79773,"bytes":195000}
15000 2 261524 {"cycles":5,"popReads":2680,"peakPump":6,"reads":297320,"maxLive":79771,"bytes":195000}
56000 0 112002 {"cycles":10,"popReads":0,"peakPump":6,"reads":2240000,"maxLive":298664,"bytes":728000}
56000 1 110039 {"cycles":10,"popReads":87208,"peakPump":6,"reads":2152792,"maxLive":297832,"bytes":728000}
56000 2 976109 {"cycles":5,"popReads":10076,"peakPump":6,"reads":1109924,"maxLive":297829,"bytes":728000}
65536 0 131074 {"cycles":10,"popReads":0,"peakPump":6,"reads":2621440,"maxLive":349523,"bytes":851968}
65536 1 128771 {"cycles":10,"popReads":101788,"peakPump":6,"reads":2519652,"maxLive":348551,"bytes":851968}
65536 2 1142603 {"cycles":5,"popReads":11804,"peakPump":6,"reads":1298916,"maxLive":348537,"bytes":851968}
immediate drain 6000 24000
immediate drain 15000 60000
immediate drain 56000 224000
*/
