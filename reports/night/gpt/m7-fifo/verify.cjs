const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto')
const s=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const pop=cut('    while (ra !== rb2)','    return -1;\n  };\n  const roomLeft')
const push=cut('    RQ[rb2] = n;', '    const o = n * 3,\n      F = Bd.where')
assert(pop.length&&push.length&&push.length<100)
function queue(N,type){
 const unique=type==='unique'
 return Function('N',`
 const ST=new Uint8Array(N),crkQueued=new Uint8Array(N),RQ=new Int32Array(N*4),seen=new Uint8Array(N)
 let ra=0,rb2=0,visits=0
 function add(n){
 ST[n]=3
 `+(unique?'if(seen[n])return;seen[n]=1;':'')+push+(type==='compact'?`
 if(ra===rb2){
 seen.fill(0)
 for(let j=0;j<RQ.length;j++){
  visits++
  const i=RQ[(ra+j)%RQ.length]
  if(ST[i]===3&&!seen[i]){seen[i]=1;RQ[rb2]=i;rb2=(rb2+1)%RQ.length}
 }
 }`:'')+`
 }
 function take(){
 `+pop.replace('const i = RQ[ra];','const i = RQ[ra];visits++;'+(unique?'seen[i]=0;':''))+`
 return -1
 }
 return {ST,crkQueued,add,take(){const i=take();if(i>=0)ST[i]=2;return i},visits:()=>visits}
 `)(N)
}
function witness(type){
 const q=queue(16,type)
 for(const i of [0,1,0,2]){q.ST[i]=2;q.add(i)}
 const first=q.take()
 q.add(first)
 return [first,q.take(),q.take(),q.take()]
}
console.log(process.version)
for(const t of ['main','compact','unique']){
 const w=witness(t);console.log(t,w)
 assert.deepEqual(w,t==='unique'?[0,1,2,0]:[0,1,0,2])
}
for(const N of [6000,15000,56000]){
 for(const t of ['main','compact','unique']){
 const q=queue(N,t)
 for(let i=0;i<4*N;i++){q.ST[i%N]=2;q.add(i%N)}
 const atFull=q.visits(),a=q.take()
 assert.equal(a,t==='main'?-1:0)
 console.log({N,t,atFull,a})
 }
}
for(const N of [16,128,1024]){
 let seed=747,diffs=0,first=-1
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let trial=0;trial<100;trial++){
  const p=queue(N,'main'),q=queue(N,'unique')
  for(let j=0;j<3*N;j++){
   const i=Math.floor(rand()*N)
   p.ST[i]=q.ST[i]=2;p.add(i);q.add(i)
   if(j%3===2){
    const x=p.take(),y=q.take()
    if(x!==y){diffs++;if(first<0)first=j;break}
   }
  }
 }
 console.log({N,diffs,first});assert(diffs>0)
}
// Finite trace experiment: 1024-entry overflow pages, drop emptied pages.
function paged(N){
 const base=new Int32Array(4*N),pages=new Map(),ST=new Uint8Array(N)
 let r=0,w=0,peak=0
 function put(i){
  ST[i]=3
  if(w<base.length)base[w]=i
  else{
   const k=Math.floor(w/1024)
   if(!pages.has(k))pages.set(k,new Int32Array(1024))
   pages.get(k)[w%1024]=i
   peak=Math.max(peak,pages.size)
  }
  w++
 }
 function take(){
  while(r<w){
   const k=Math.floor(r/1024)
   const i=r<base.length?base[r]:pages.get(k)[r%1024]
   if(++r%1024===0)pages.delete(k)
   if(r===w){pages.clear();r=w=0}
   if(ST[i]===3){ST[i]=2;return i}
  }
  return -1
 }
 return {put,take,peak:()=>peak}
}
for(const N of [6000,15000,56000]){
 const p=paged(N),fifo=[],live=new Uint8Array(N)
 let r=0
 function take(){let x=-1;while(r<fifo.length){let i=fifo[r++];if(live[i]){live[i]=0;x=i;break}}assert.equal(p.take(),x);return x}
 for(let j=0;j<12*N;j++){
  const i=j*7919%N
  p.put(i);fifo.push(i);live[i]=1
  if(j%4===3)take()
 }
 while(take()>=0){}
 console.log({N,events:fifo.length,peakExtraBytes:p.peak()*4096})
}
/*
M7 回收顺序与溢出页，供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，接 d1193cc。
基线根目录 node reports/night/gpt/m7-fifo/verify.cjs game/bldg.js
独立包替换脚本路径。原始输出附后。
提取实际环形读写片段，模拟唤醒、静止与回收。否决入队即去重。依次落定0、1、0、2，取出0再落定，旧的第二条0仍能选中重新静止的0，去重会优先选2。未满环合成压力三档300条序列中297条出现顺序差异，各序列遇首次差异停止。并非实际游戏发生率。上轮满环去重也不能声称长期等价。
三档满环 atFull 为累计访问旧记录数。另测1024项溢出页，按顺序存储并释放读完的页，924000次合成入队及相应出队与无限FIFO模型一致。极致额外页峰值1798144字节，不含Map开销。写入不扫旧记录，但未清空时基数组不循环复用，积压内存无硬上限，出队仍可长扫，暂不采纳。未覆盖锁定、预约回退、实机时间。下一步测试固定内存下仅满环时显式淘汰的语义代价。无游戏补丁。
v24.24.0
main [ 0, 1, 0, 2 ]
compact [ 0, 1, 0, 2 ]
unique [ 0, 1, 2, 0 ]
{ N: 6000, t: 'main', atFull: 0, a: -1 }
{ N: 6000, t: 'compact', atFull: 24000, a: 0 }
{ N: 6000, t: 'unique', atFull: 0, a: 0 }
{ N: 15000, t: 'main', atFull: 0, a: -1 }
{ N: 15000, t: 'compact', atFull: 60000, a: 0 }
{ N: 15000, t: 'unique', atFull: 0, a: 0 }
{ N: 56000, t: 'main', atFull: 0, a: -1 }
{ N: 56000, t: 'compact', atFull: 224000, a: 0 }
{ N: 56000, t: 'unique', atFull: 0, a: 0 }
{ N: 16, diffs: 97, first: 20 }
{ N: 128, diffs: 100, first: 110 }
{ N: 1024, diffs: 100, first: 704 }
{ N: 6000, events: 72000, peakExtraBytes: 196608 }
{ N: 15000, events: 180000, peakExtraBytes: 483328 }
{ N: 56000, events: 672000, peakExtraBytes: 1798144 }
*/
