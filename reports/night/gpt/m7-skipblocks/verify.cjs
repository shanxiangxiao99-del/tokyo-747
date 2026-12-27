const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto')
const s=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const pop=cut('    while (ra !== rb2)','    return -1;\n  };\n  const roomLeft')
const push=cut('    RQ[rb2] = n;', '    const o = n * 3,\n      F = Bd.where')
assert(pop.length&&push.length&&push.length<100)
const decl='RQ = new Int32Array(MAXP * 4);'
assert(s.includes(decl))
const nd='RQ = new Int32Array(MAXP * 4),\n    rqSame = new Int32Array(Math.ceil(RQ.length / 64)), rqOther = new Int32Array(rqSame.length);'
const add=push.replace('    RQ[rb2]',`    const block = rb2 >>> 6;
    if ((rb2 & 63) === 0) {
      rqSame[block] = n;
      rqOther[block] = -1;
    } else if (rqSame[block] >= 0 && rqSame[block] !== n) {
      if (rqOther[block] < 0) rqOther[block] = n;
      else if (rqOther[block] !== n) rqSame[block] = -1;
    }
    RQ[rb2]`)
const skip=pop.replace('      const i = RQ[ra];',`      // Only skip wholly pending blocks with at most two currently unusable ids.
      if ((ra & 63) === 0 && (ra < rb2 ? rb2 - ra : RQ.length - ra) >= 64) {
        const id = rqSame[ra >>> 6], other = rqOther[ra >>> 6];
        if (id >= 0 && (ST[id] !== 3 || crkQueued[id]) && (other < 0 || ST[other] !== 3 || crkQueued[other])) {
          ra = (ra + 64) % RQ.length;
          continue;
        }
      }
      const i = RQ[ra];`)
if(process.argv[3])fs.writeFileSync(process.argv[3],s.replace(decl,nd).replace(push,add).replace(pop,skip),{flag:'wx'})
function build(MAXP,opt){
 const def=opt==='skip'?nd:decl
 return Function('MAXP',`
 const ST=new Uint8Array(MAXP),crkQueued=new Uint8Array(MAXP),${def}
 let ra=0,rb2=0,work=0,budget=Infinity
 function put(n){${opt==='skip'?add:push}}
 function slot(){${(opt==='skip'?skip:pop).replace('while (ra !== rb2) {','while (ra !== rb2) { if(work>=budget)return -2;work++;')}return -1}
 function reserve(count,cap=Infinity){
  const before=ra,ids=[]
  work=0;budget=cap
  while(ids.length<count){
   const i=slot()
   if(i<0){ra=before;return [i,ra]}
   if(!ids.includes(i))ids.push(i)
  }
  return [ids,ra]
 }
 return {put,ST,crkQueued,reserve,work:()=>work,reset(){ra=rb2=0}}
 `)(MAXP)
}
console.log(process.version)
for(const n of [6000,15000,56000]){
 for(const pattern of ['same','alternating','three','locked']){
  const a=build(n,'plain'),b=build(n,'skip')
  for(const q of [a,b]){
   for(let j=0;j<4*n-9;j++)q.put(pattern==='alternating'?j%2:pattern==='three'?[0,1,10][j%3]:0)
   if(pattern==='locked'){q.ST[0]=3;q.crkQueued[0]=1}
   for(let j=2;j<10;j++){q.put(j);q.ST[j]=3}
  }
  for(let k=0;k<16;k++)assert.deepEqual(a.reserve(8,4096),[-2,0])
  assert.deepEqual(a.reserve(8),b.reserve(8))
  console.log(n,pattern,'cap miss 16/16',a.work(),b.work())
 }
}
for(const n of [17,65,6000,56000]){
 const a=build(n,'plain'),b=build(n,'skip')
 let seed=747,len=0,h=0,wrap=0,ok=0,fail=0
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>6)
 for(let j=0;j<20000;j++){
  if(j===10000){a.reset();b.reset();len=h=0}
  let id=rnd()%n
  const m=Math.min(4*n-1-len,rnd()%190)
  for(let i=0;i<m;i++){if(j%3===0)id=rnd()%n;a.put(id);b.put(id)}
  len+=m
  for(let i=0;i<12;i++){
   const k=i?rnd()%n:id
   a.ST[k]=b.ST[k]=rnd()%3?3:2
   a.crkQueued[k]=b.crkQueued[k]=+(rnd()%7===0)
  }
  const count=1<<(rnd()%4),x=a.reserve(count),y=b.reserve(count)
  assert.deepEqual(x,y)
  if(x[0]===-1){fail++;continue}
  ok++
  if(x[1]<h)wrap++
  len-=(x[1]-h+4*n)%(4*n);h=x[1]
  for(const k of x[0])a.ST[k]=b.ST[k]=2
  assert(len>=0)
 }
 console.log({n,ok,fail,wrap})
}
/*
M7 回收出队限额与重复编号，供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，接自有 f840878。
基线根目录 node reports/night/gpt/m7-skipblocks/verify.cjs game/bldg.js
独立包替换脚本路径。可追加新的临时文件名生成候选。two.patch 与脚本内变换相同，one.cjs 和 skip.patch 是早期单编号对照，命令同上。首次拼接误用相对路径导致 assert 未定义，修正后两版语法和 git apply --check 通过。
从原代码提取回收环读写。无自由栈，模拟8槽预约，尾部8个有效槽。硬限4096次循环且失败回滚，在三档四种前缀中各16次全部失败，不采纳。改按64项记录至多两个不同编号，整块在待处理范围且两个编号当前都不可用才跳过。动态锁定、复用、重置与跨环随机对照四档共80000次，预约编号与最终读指针逐次一致。极致额外28000字节。输出为上限失败次数及不限额原版/候选循环数。
极致同号或双号交替失效前缀从223999次到3562次，三号无改善。单编号版对交替无收益。未解决满环判空，未与其他补丁叠加。模拟压力不代表真实分布，写入和普通出队增加判断，未量实际CPU、帧时间或GPU。仅实验候选，下一步检查真实连续编号出现条件和分散负载代价。
v24.24.0
6000 same cap miss 16/16 23999 437
6000 alternating cap miss 16/16 23999 437
6000 three cap miss 16/16 23999 23999
6000 locked cap miss 16/16 23999 437
15000 same cap miss 16/16 59999 968
15000 alternating cap miss 16/16 59999 968
15000 three cap miss 16/16 59999 59999
15000 locked cap miss 16/16 59999 968
56000 same cap miss 16/16 223999 3562
56000 alternating cap miss 16/16 223999 3562
56000 three cap miss 16/16 223999 223999
56000 locked cap miss 16/16 223999 3562
{ n: 17, ok: 11104, fail: 8896, wrap: 2737 }
{ n: 65, ok: 18247, fail: 1753, wrap: 2742 }
{ n: 6000, ok: 19958, fail: 42, wrap: 34 }
{ n: 56000, ok: 19665, fail: 335, wrap: 3 }
*/
