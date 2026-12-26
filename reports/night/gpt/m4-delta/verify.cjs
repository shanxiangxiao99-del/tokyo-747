// M4 + M7 | node verify.cjs game/bldg.js game/fall.js
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)
let seed=747
function rand(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
function run(n,holes,mode){
 const alloc=m=>Array.from({length:7},(_,k)=>new Float32Array(m*(k===6?1:4)))
 const S=alloc(n),B=S[1],D=S[3],map=new Int32Array(n),idx=new Int32Array(n*2)
 // Split output buffers; worst case both passes include every .5 style.
 let O=[alloc(n),alloc(n)],length=[0,0]
 for(const a of S)for(let j=0;j<a.length;j++)a[j]=rand()
 for(let i=0;i<n;i++){
  B[4*i+3]=rand()<.25?0:1
  D[4*i]=i>0&&i<n-1&&rand()<holes?0:1
 }
 function copy(k,i,t,j){
  const a=S[k],b=O[t][k],x=i*4,y=j*4
  b[y]=a[x];b[y+1]=a[x+1];b[y+2]=a[x+2];b[y+3]=a[x+3]
 }
 function put(i,t){
  const j=length[t]++
  idx[t*n+j]=i;map[i]=t*n+j
  for(let k=0;k<6;k++)copy(k,i,t,j)
  O[t][6][j]=S[6][i]
 }
 function rebuild(){
  length[0]=length[1]=0
  for(let i=0;i<n;i++){
   map[i]=-1
   if(D[4*i]<=0)continue
   const v=B[4*i+3]
   if(!(v<.5))put(i,0)
   if(!(v>.5)){put(i,1);if(!(v<.5))map[i]=-2}
  }
 }
 function verify(){
  for(let t=0;t<2;t++){
   let j=0
   for(let i=0;i<n;i++){
    if(D[4*i]<=0||(t?B[4*i+3]>.5:B[4*i+3]<.5))continue
    assert.equal(idx[t*n+j],i)
    for(let k=0;k<7;k++){
     const w=k===6?1:4
     for(let r=0;r<w;r++)if(!Object.is(S[k][i*w+r],O[t][k][j*w+r]))throw Error([t,i,j,k,r])
    }
    j++
   }
   assert.equal(j,length[t])
  }
  checks++
 }
 const flags=new Uint8Array(n)
 let checks=0,full=0,dyn=0
 const fall=fs.readFileSync(process.argv[3],'utf8')
 assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(fall)+'\0'+fall).digest('hex'),'63f6db973545741c8721730496f3f9fb6fc72168')
 const write=Function('X','Q','iP','iQ','o','e','mxx','myy','mzz','q0',fall.split('\n').slice(1590,1597).join('\n'))
 const X=new Float32Array(n*3),Q=new Float32Array(n*4),q={x:0,y:0,z:0,w:1}
 function emit(i,t,old){
  const j=length[t]++,p=t*n+j,f=flags[i]
  if(j>=old||idx[p]!==i||(f&1)){
   idx[p]=i;full++
   for(let k=0;k<6;k++)copy(k,i,t,j)
   O[t][6][j]=S[6][i]
  }else if(f&2){
   copy(4,i,t,j);copy(5,i,t,j);O[t][6][j]=S[6][i];dyn++
  }
 }
 function delta(){
  const a=length[0],b=length[1]
  length[0]=length[1]=0
  for(let i=0;i<n;i++){
   if(D[4*i]<=0)continue
   const v=B[i*4+3]
   if(!(v<.5))emit(i,0,a)
   if(!(v>.5))emit(i,1,b)
  }
  flags.fill(0)
 }
 rebuild()
 const ref=[alloc(n),alloc(n)],packed=O
 // Independent reference buffers and order, never repair the candidate.
 const ridx=new Int32Array(n*2),rl=[0,0]
 function baseline(){
  rl[0]=rl[1]=0
  for(let i=0;i<n;i++){
   if(D[i*4]<=0)continue
   const v=B[i*4+3]
   if(!(v<.5))basePut(i,0)
   if(!(v>.5))basePut(i,1)
  }
 }
 function basePut(i,t){
  const j=rl[t]++;ridx[t*n+j]=i
  for(let k=0;k<6;k++)copy(k,i,t,j)
  ref[t][6][j]=S[6][i]
 }
 const times=[[],[]],slots=new Int32Array(2800)
 let mismatch=0
 // Negative control: standing piece directly updated by fall.js, not in active list.
 write(X,Q,S[4],S[5],0,0,91,92,93,q);delta()
 const t=B[3]>.5?0:1
 assert.notEqual(O[t][4][0],91);flags[0]=2;delta();verify()
 for(let f=0;f<96;f++){
  for(let j=0;j<slots.length;j++){
   const i=slots[j]=Math.floor(rand()*n)
   q.y=rand();write(X,Q,S[4],S[5],3*i,4*i,f,j,i,q)
   S[4][4*i+3]=rand();S[6][i]=f
  }
  const first=mode==='early'?1:mode==='tail'?n-128:Math.floor(rand()*(n-128))
  for(let j=0;j<64;j++){
   const i=first+j
   S[0][4*i]=f
   if(mode!=='same'){D[4*i]=rand()<.25?0:1;B[4*i+3]=j===0?.5:rand()<.25?0:1}
  }
  full=dyn=0
  for(let j=0;j<2;j++){
   const k=(j+f)%2;O=k?packed:ref
   const start=performance.now()
   if(k){for(const i of slots)flags[i]|=2;flags.fill(1,first,first+64);delta()}
   else baseline()
   if(f>=16)times[k].push(performance.now()-start)
  }
  O=packed;verify();assert.deepEqual(rl,length)
  for(let t=0;t<2;t++)for(let k=0;k<7;k++){
   const bytes=length[t]*(k===6?4:16)
   if(Buffer.compare(Buffer.from(ref[t][k].buffer,0,bytes),Buffer.from(packed[t][k].buffer,0,bytes)))mismatch++
  }
  if(f>=16){totalFull+=full;totalDyn+=dyn}
 }
 assert.equal(mismatch,0)
 const ms=times.map(a=>{a.sort((x,y)=>x-y);return [a[39],a[75],a[79]].map(v=>+v.toFixed(4))})
 console.log({mode,checks,mismatch,full:totalFull/80,dynamic:totalDyn/80,ms})
}
let totalFull,totalDyn
for(const m of ['same','tail','early','random']){
 seed=747;totalFull=totalDyn=0;run(56000,.25,m)
}
{
// Stable within each class, consecutive pages rendered separately.
const assert=require('node:assert/strict')
for(const size of [512,2048,8192,56000]){
 let seed=747
 const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const s=new Uint8Array(56000)
 for(let i=0;i<s.length;i++)s[i]=rand()<.25?0:rand()<.25?1:2
 function pack(){
  const p=[]
  for(let i=0;i<s.length;i+=size)for(const t of [1,2]){
   const a=[]
   for(let j=i;j<Math.min(i+size,s.length);j++)if(s[j]&t)a.push(j)
   p.push(a)
  }
  return p
 }
 let prev=pack(),max=0,sum=0,calls=0
 for(let f=0;f<100;f++){
  const start=f<50?1:Math.floor(rand()*55936)
  for(let i=start;i<start+64;i++)s[i]=rand()<.25?0:rand()<.25?1:2
  const cur=pack();let moved=0
  for(let k=0;k<cur.length;k++){
   calls+=Number(cur[k].length>0)
   for(let j=0;j<cur[k].length;j++){
    const i=cur[k][j]
    if(i!==prev[k][j]||(i>=start&&i<start+64))moved++
   }
  }
  for(let t=0;t<2;t++){
   let last=-1
   for(let k=t;k<cur.length;k+=2)for(const i of cur[k]){assert(i>last);last=i}
  }
  max=Math.max(max,moved);sum+=moved;prev=cur
 }
 console.log({size,meanCopies:sum/100,max,meanDraws:calls/100})
}
}
/*
# M4/M7 分类压实的更新位置与成本
洛杉矶 2026-12-26。Kevin 指定，接续 night-gpt 2878ac3。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，Node 24.24.0。未引入他组数据。供 Claude 评审。
在基线根目录执行 node reports/night/gpt/m4-delta/verify.cjs game/bldg.js game/fall.js。脚本包含两个独立实验，原始输出附后。解压后按实际位置调整脚本路径。
1. 原码核查。bldg.js 312–349 创建、清槽，253 写 iT，991–992 修改 iP.w，2906 起只从 ST>=2 同步位置和旋转。fall.js 486、1177、1200、1545–1551、1591–1600、1624–1630 另有直接写入。仅跟踪活动槽不够。提取 fall.js 1591–1597 原赋值，模拟未登记槽，复现旧值，登记后恢复。只核这两个文件，不保证全仓写点覆盖。
2. 每组 56000 槽约四分之一为空，96 次更新，每次随机有放回写 2800 个动态槽，并连续修改 64 个静态槽。same 保持分类，tail、early、random 在尾部、前部或随机处改存活与分类。对照全量稳定分类，候选逐槽扫描，比较每类目标排名上次槽号，换位或静态变化复制全属性，否则按标记复制 P/Q/T。含 0.5 双类。两轮各 384 次有效前缀七数组字节对比均一致。checks 另含每组一次修复验证。full/dynamic 是后80轮每轮平均复制实例数。ms 依次全量、候选，各为中位、p95、最大；交替顺序，含标记循环及清零，源数据写入和验证不计时。独立 Node 合成成本，不代表游戏帧耗。
结论：同类不换位时中位约 3.08–3.21 降至 0.68–0.70 ms。前部 64 槽变化却平均引发 39008 个整实例复制，两轮候选中位都慢于全量。撤回无条件增量方案，不能按修改数量单独决策。
3. 另用固定随机序列比较分页，每档100次，前50次改头部、后50次改随机段。8192 槽一页时，全属性复制平均 29858→4377，非空页按类独立提交 2→14 次。只计逻辑复制和绘制批次，未量分页耗时、额外显存、驱动、跨帧、材质排序或视觉。暂不改游戏。下一步实测分页 CPU 成本与跨页变更。Kevin 最终决定。
v24.24.0 linux x64
{
  mode: 'same',
  checks: 97,
  mismatch: 0,
  full: 48.1375,
  dynamic: 2047.325,
  ms: [ [ 3.208, 5.4634, 5.9054 ], [ 0.6994, 1.3303, 2.3247 ] ]
}
{
  mode: 'tail',
  checks: 97,
  mismatch: 0,
  full: 97.95,
  dynamic: 2043.275,
  ms: [ [ 3.4697, 5.7468, 6.6732 ], [ 1.2377, 2.9445, 3.9783 ] ]
}
{
  mode: 'early',
  checks: 97,
  mismatch: 0,
  full: 39008.175,
  dynamic: 146.35,
  ms: [ [ 4.6909, 8.0607, 11.4794 ], [ 6.2128, 11.6886, 17.2502 ] ]
}
{
  mode: 'random',
  checks: 97,
  mismatch: 0,
  full: 20494.6875,
  dynamic: 1050.2,
  ms: [ [ 3.7188, 6.0007, 10.3435 ], [ 3.0464, 5.9905, 8.3529 ] ]
}
v24.24.0 linux x64
{
  mode: 'same',
  checks: 97,
  mismatch: 0,
  full: 48.1375,
  dynamic: 2047.325,
  ms: [ [ 3.0836, 5.5548, 12.1876 ], [ 0.6825, 1.6549, 7.4441 ] ]
}
{
  mode: 'tail',
  checks: 97,
  mismatch: 0,
  full: 97.95,
  dynamic: 2043.275,
  ms: [ [ 3.9016, 5.9972, 8.5389 ], [ 1.0052, 2.5157, 5.5382 ] ]
}
{
  mode: 'early',
  checks: 97,
  mismatch: 0,
  full: 39008.175,
  dynamic: 146.35,
  ms: [ [ 4.0327, 6.8828, 21.6664 ], [ 4.3131, 7.3239, 9.4075 ] ]
}
{
  mode: 'random',
  checks: 97,
  mismatch: 0,
  full: 20494.6875,
  dynamic: 1050.2,
  ms: [ [ 4.6467, 7.3707, 9.2526 ], [ 3.3464, 6.9104, 15.3935 ] ]
}
{ size: 512, meanCopies: 293.58, max: 430, meanDraws: 220 }
{ size: 2048, meanCopies: 1103.23, max: 1566, meanDraws: 56 }
{ size: 8192, meanCopies: 4376.98, max: 6157, meanDraws: 14 }
{ size: 56000, meanCopies: 29858.33, max: 41921, meanDraws: 2 }
*/
