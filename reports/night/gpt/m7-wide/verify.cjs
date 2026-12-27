const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto')
const s=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const pop=cut('    while (ra !== rb2)','    return -1;\n  };\n  const roomLeft')
const push=cut('    RQ[rb2] = n;', '    const o = n * 3,\n      F = Bd.where')
assert(pop.length&&push.length&&push.length<100)
const decl='RQ = new Int32Array(MAXP * 4);'
assert(s.includes(decl))
const wide='RQ = MAXP <= 65536 ? new Uint16Array(MAXP * 8) : new Int32Array(MAXP * 4);'
const fix=push+`    if (rb2 === ra) {
      const seen = new Uint8Array(MAXP);
      for (let j = 0; j < RQ.length; j++) {
        const i = RQ[(ra + j) % RQ.length];
        if (ST[i] !== 3 || seen[i]) continue;
        seen[i] = 1;
        RQ[rb2] = i;
        rb2 = (rb2 + 1) % RQ.length;
      }
    }
`
if(process.argv[3])fs.writeFileSync(process.argv[3],s.replace(decl,wide).replace(push,fix),{flag:'wx'})
function queue(MAXP,mode,start){
 const def=mode==='wide'?wide:decl
 const add=mode==='drop'?push+'if(rb2===ra)ra=(ra+1)%RQ.length;':mode==='main'?push:fix
 return Function('MAXP','start',`
 const ST=new Uint8Array(MAXP),crkQueued=new Uint8Array(MAXP),${def}
 let ra=start%RQ.length,rb2=ra,visits=0
 function put(n){ST[n]=3;${add.replace('const i = RQ','visits++;const i = RQ')}}
 function slot(){${pop}return -1}
 function take(){const n=slot();if(n>=0)ST[n]=2;return n}
 return {put,take,ST,crkQueued,bytes:RQ.byteLength,visits:()=>visits}
 `)(MAXP,start)
}
console.log(process.version)
for(const n of [6000,15000,56000,65536,65537]){
 const cap=n<=65536?8*n:4*n
 for(const start of [0,cap-3]){
  for(const mode of ['main','drop','compact','wide']){
   const q=queue(n,mode,start)
   assert.equal(q.bytes,16*n)
   q.put(n-1);q.crkQueued[n-1]=1
   for(let j=1;j<4*n;j++){q.ST[0]=2;q.put(0)}
   q.crkQueued[n-1]=0
   const first=q.take()
   assert.equal(first,mode==='main'?-1:mode==='drop'?0:n-1)
   if(mode==='drop')assert.equal(q.take(),-1)
  }
 }
 const q=queue(n,'wide',cap-3)
 for(let j=0;j<cap;j++){q.ST[j%n]=2;q.put(j%n)}
 assert.equal(q.visits(),cap)
 for(let j=0;j<n;j++)assert.equal(q.take(),j)
 assert.equal(q.take(),-1)
 console.log({n,bytes:q.bytes,dropLost:n-1,wideFullVisits:q.visits()})
}
for(const mode of ['compact','wide']){
 const n=56000,q=queue(n,mode,0)
 let last=0,peak=0,spikes=0
 for(let j=0;j<32*n;j++){
  q.ST[j%n]=2;q.put(j%n)
  const v=q.visits()
  if(v>last){spikes++;peak=Math.max(peak,v-last);last=v}
 }
 console.log({mode,spikes,peak,total:last})
}
// Pre-overflow compatibility: compare against an unbounded history
for(const n of [16,128,1024]){
 let diffs=[0,0]
 for(let trial=1;trial<=100;trial++){
  let seed=trial,r=0
  const qs=['compact','wide'].map(m=>queue(n,m,3)),live=new Uint8Array(n),hist=[],bad=[false,false]
  for(let j=0;j<7*n;j++){
   const i=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8
   const k=i%n
   hist.push(k);live[k]=1
   for(const q of qs){q.ST[k]=2;q.put(k)}
   if(j%8===7){
    let x=-1
    while(r<hist.length){const z=hist[r++];if(live[z]){live[z]=0;x=z;break}}
    qs.forEach((q,t)=>{if(q.take()!==x)bad[t]=true})
   }
  }
  bad.forEach((b,t)=>diffs[t]+=+b)
 }
 console.log({n,diffs});assert.equal(diffs[1],0)
}
/*
M7 固定内存回收队列，供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，接自有 c67dd20、d1193cc。
基线根目录 node reports/night/gpt/m7-wide/verify.cjs game/bldg.js
独立包替换脚本路径，可追加不存在的临时文件名生成实验副本。变换嵌入脚本，包内 wide.patch 仅用于复现，撤回不建议集成。node --check 和 git apply --check 通过。
提取实际出入队片段。五档容量各两种环起点，首件锁定，其后同一槽反复落定，写满原环后解锁。直接丢最旧记录在10组均丢掉唯一对应记录。否决。
改以无符号16位存编号，容量超过65536回退。环本体字节不变，满环仍沿用上轮临时 seen 数组和保序压实。对未到新上限的7N次入队序列，旧4N压实与8N候选相对无限队列的分歧序列数见 diffs，两列各300条合计253和0。不能外推到新环溢出之后。
极致模拟连续32N次循环落定，无出队。压实10→4次，总访问224万→179.2万，单次峰值22.4万→44.8万。优先长帧故撤回，保留反例。峰值为访问次数，未量时长、真实触发率、GPU或预约联动。下一步评估限制每次清理工作量。原始输出如下。
v24.24.0
{ n: 6000, bytes: 96000, dropLost: 5999, wideFullVisits: 48000 }
{ n: 15000, bytes: 240000, dropLost: 14999, wideFullVisits: 120000 }
{ n: 56000, bytes: 896000, dropLost: 55999, wideFullVisits: 448000 }
{ n: 65536, bytes: 1048576, dropLost: 65535, wideFullVisits: 524288 }
{ n: 65537, bytes: 1048592, dropLost: 65536, wideFullVisits: 262148 }
{ mode: 'compact', spikes: 10, peak: 224000, total: 2240000 }
{ mode: 'wide', spikes: 4, peak: 448000, total: 1792000 }
{ n: 16, diffs: [ 54, 0 ] }
{ n: 128, diffs: [ 99, 0 ] }
{ n: 1024, diffs: [ 100, 0 ] }
*/
