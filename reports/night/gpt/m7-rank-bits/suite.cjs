/*
# M7 Astra，辅 M4 | 用按类位图直接定位碎件
2026-12-28 洛杉矶。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，team-hub edd3f8478d4780c5ad3b1e672559fa6cff4093bb。接本人 night-gpt 0bf8e5b31dd35bacc51d46fc88becab0afa82392。只做离线验证，供 Claude 审阅，无主线补丁。

建议下一步用真实槽位变更轨迹验证动态写入密度分界。以之前的 384/32 离线候选为对照，两张成员位图各 1750 个 Uint32，每类 1751 个 Uint16 前缀计数。动态写入用前缀加当前字低位人数定位两类中的目标位置，避免逐一检查 56000 个源槽。静态变更先按旧排名规划搬移，再更新位图和排名。新增索引每个候选 21004 字节，384段扩至768段时共享的规划区另增7680字节。计时脚本给所有策略分配同构状态，不能当作进程内存测量。

- 原型一，2800次动态写。固定布局20组中位数全部低于384/32（384/-1 对照）。聚集96段正反序 633→271、580→254 微秒。逐帧变化时要看长尾，超过384段会重建，2800次正反序中位数2142→1015、1633→809，但P95反升5017→6469、5218→5259。28000次写两轮中位数都退化。撤回始终启用384段索引的建议。
- 原型二，768/-2 在2800次写用索引，28000次走扫描，切回索引时从当前两段有序ID恢复位图并重算排名。阈值14000只用来分隔两个负载点，未确认最优。相对同轮384/32，2800次正反序中位数1744→1002、1980→1150微秒，P95 4238→2312、5110→2689。每4帧交替两档，正反序中位数2627→2305、2456→2117，P95 5764→5255、5431→5024。持续28000次正反序中位数3542→3812、3714→3492，P95均变慢。扩容与切换同时影响结果，见768/-1单独对照。
- 压力测试增加900个分散槽，强制进入重建分支。40帧四种策略通过。反例故意不从ID恢复，帧编号8两类数量不符，说明回切不能直接复用历史位图。该反例仅针对候选。
- 正向逐帧校验共8080次策略执行，含固定2160、变动1920、扩展3840、压力160。每次核对两类数量、稳定ID顺序、七属性字节。相同输入复用于多策略。真实源只校验 Git blob、着色器条件、实例打包表达式。其余合成。固定两类各31500容量，不含单类超容；不覆盖所有游戏写入口和真实空洞分布。动态序列由公式给出，索引版会重新遍历公式；未计从游戏收集变化列表、类标记输入生成、GPU及绘制，不能换算成整帧或FPS。测试没有改动游戏文件。

## 复现
基线根目录执行以下 bash。GitHub 的 suite.cjs 包含三个测试和可解压原始输出。解压附件可直接用其中 suite.cjs 或 run.cjs、extension.cjs、stress.cjs 分别代替默认、--ext、--stress。
P=reports/night/gpt/m7-rank-bits/suite.cjs
for r in '' '--reverse'; do
 node "$P" game/bldg.js game/city.js $r
 for d in 2800 28000; do
  node "$P" game/bldg.js game/city.js --moving --classes --dyn=$d $r
  node "$P" game/bldg.js game/city.js --ext --moving --classes --dyn=$d $r
 done
 node "$P" game/bldg.js game/city.js --ext --moving --classes --mixed $r
done
node "$P" game/bldg.js game/city.js --stress --classes --mixed
node "$P" game/bldg.js game/city.js --stress --classes --mixed --fault
node "$P" --logs

日志 fixed、move 对应默认；ext 对应扩展；stress 对应压力对照。配置斜杠前为段数上限。384/32 是上轮扫描；384/-1 和768/-1 是索引且所有非空移位区均批移；384/-32 是索引且短于32条的区间改从源重采；768/-2 是扩展混合。固定 raw 元组依次为局部总微秒、规划及定位微秒（扫描版不含随后逐槽查找，两者仅总时间可直接比较）、整条重采数、动态复制数、搬移条数、批移区间数。med 取36帧去前12帧上中位。moveUs 是160帧去前16帧上中位、P95和全部耗时。反序轮换起点，Node 运行时间会波动。
*/
if(process.argv.includes('--logs')){process.stdout.write(require('node:zlib').gunzipSync(Buffer.from(logs(),'base64')))}else if(process.argv.includes('--stress')){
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

const cap=N*9/8
const bits=new Uint32Array(N/32)
function ranges(starts,ends,limit){
 let prev=0,n=0
 for(let j=0;j<bits.length;j++){
  const w=bits[j]
  let diff=w^((w<<1)|prev)
  prev=w>>>31
  while(diff){
   const bit=diff&-diff,i=j*32+31-Math.clz32(bit)
   if(w&bit){if(n===limit)return limit+1;starts[n++]=i}
   else ends[n-1]=i
   diff^=bit
  }
 }
 if(prev)ends[n-1]=N
 return n
}

const configs=[[384,32],[384,-1],[768,-1],[768,-2]]
let dynamic=Number(process.argv.find(a=>a.startsWith('--dyn='))?.slice(6)??2800)
assert(dynamic>=0&&dynamic<=N&&Number.isInteger(dynamic))
const reverse=process.argv.includes('--reverse')
function alloc(){
 return {mask:[new Uint32Array(W),new Uint32Array(W)],pre:[new Uint16Array(W+1),new Uint16Array(W+1)],lastA:0,lastB:cap/2,id:new Int32Array(cap).fill(-1),
   A:widths.map(w=>new Uint32Array(cap*w)),rows:[]}
}
const starts=new Int32Array(769),ends=new Int32Array(769),plan=new Int32Array(3*769)
const full=new Int32Array(cap),motion=new Int32Array(cap)
function step(state,limit,threshold,writes,parity,f){
 const {id,A,lastA,lastB}=state
 function copy(list,n,start){
  for(let p=0;p<n;p++){
   const j=list[p],i=id[j],x=i*4,y=j*4
   for(let k=start;k<6;k++){
    const a=A[k],b=S[k]
    a[y]=b[x];a[y+1]=b[x+1];a[y+2]=b[x+2];a[y+3]=b[x+3]
   }
   A[6][j]=S[6][i]
  }
 }
  const pre=performance.now()
  flags.fill(0)
  bits.fill(0)
  for(let j=0;j<writes.length;j++){
   const i=writes[j],p=parity[i]
   D[4*i]=(f+p)&1
   flags[i]=2;S[0][4*i]=f
   bits[i>>>5]|=1<<(i&31)
  }
  for(let j=0;j<dynamic;j++){
   const i=(j*19+f*73)%N
   flags[i]||=1;S[4][4*i]=f;S[5][4*i]=f+1;S[6][i]=f+2
  }
  let nf=0,nd=0,a=0,b=cap/2
  function emit(i,j){
   if(id[j]!==i||flags[i]===2){id[j]=i;full[nf++]=j}
   else if(flags[i])motion[nd++]=j
  }
  const t=performance.now(),overhead=t-pre
  const events=ranges(starts,ends,limit)
  let moved=0,slides=0
  if(f&&events<=limit){
   let n=events
   for(let c=0;c<2;c++){
    const base=c*cap/2,end=c?lastB:lastA
    function rank(i){
     let l=base,r=end
     while(l<r){const m=(l+r)>>>1;if(id[m]<i)l=m+1;else r=m}
     return l
    }
    function size(i,stop){
     let count=0
     for(let j=i;j<stop;j++)if(D[j*4]>0&&!(c?B[j*4+3]>.5:B[j*4+3]<.5))count++
     return count
    }
    let d=0,last=base,m=0
    for(let p=0;p<=n;p++){
     const x=p<n?rank(starts[p]):end
     if(d&&x-last>=threshold){
      plan[m++]=last;plan[m++]=x;plan[m++]=d
     }
     if(p<n){
      last=rank(ends[p])
      d+=size(starts[p],ends[p])-(last-x)
     }
    }
    assert(end+d<=base+cap/2)
    function slide(l,r,d){
     if(!d||l===r)return
     id.copyWithin(l+d,l,r)
     for(let k=0;k<7;k++){
      const m=widths[k]
      A[k].copyWithin((l+d)*m,l*m,r*m)
     }
     slides++;moved+=r-l
    }
    for(let p=0;p<m;p+=3)if(plan[p+2]<0)slide(plan[p],plan[p+1],plan[p+2])
    for(let p=m-3;p>=0;p-=3)if(plan[p+2]>0)slide(plan[p],plan[p+1],plan[p+2])
   }
  }
  const mid=performance.now()
  for(let i=0;i<N;i++)if(D[4*i]>0){
   if(!(B[4*i+3]<.5))emit(i,a++)
   if(!(B[4*i+3]>.5))emit(i,b++)
  }
 {id.fill(-1,a,lastA);id.fill(-1,b,lastB)}state.lastA=a;state.lastB=b
  const u=performance.now();copy(full,nf,0)
  const v=performance.now();copy(motion,nd,4)
  const z=performance.now()

  state.rows.push([Math.round((z-pre)*1000),Math.round((mid-t)*1000),nf,nd,moved,slides])
  return events
}

const W=N>>>5
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}
function indexed(state,limit,threshold,writes,parity,f){
 const {id,A,lastA,lastB}=state
 const begin=performance.now()
 flags.fill(0);bits.fill(0)
 for(let j=0;j<writes.length;j++){
  const i=writes[j]
  D[i*4]=(f+parity[i])&1
  flags[i]=2;S[0][4*i]=f
  bits[i>>>5]|=1<<(i&31)
 }
 for(let j=0;j<dynamic;j++){
  const i=(j*19+f*73)%N
  flags[i]||=1;S[4][4*i]=f;S[5][4*i]=f+1;S[6][i]=f+2
 }
 const t=performance.now(),events=ranges(starts,ends,limit)
 let nf=0,nd=0,moved=0,slides=0
 const rebuild=!f||events>limit
 if(state.invalid&&!rebuild&&!process.argv.includes("--fault")){
  for(let c=0;c<2;c++){
   const mask=state.mask[c],pre=state.pre[c]
   const base=c*cap/2,end=c?lastB:lastA
   mask.fill(0)
   for(let j=base;j<end;j++){
    const i=id[j]
    mask[i>>>5]|=1<<(i&31)
   }
   pre[0]=base
   for(let j=0;j<W;j++)pre[j+1]=pre[j]+pop(mask[j])
  }
 }
 state.invalid=false
 for(let c=0;c<2;c++){
  const mask=state.mask[c],pre=state.pre[c],base=c*cap/2,end=c?lastB:lastA
  function active(i){
   const v=B[i*4+3]
   return D[i*4]>0&&!(c?v>.5:v<.5)
  }
  if(rebuild){
   mask.fill(0)
   for(let i=0;i<N;i++)if(active(i))mask[i>>>5]|=1<<(i&31)
  }else if(events){
   let m=0,last=base,d=0
   // Compute all old ranks before mutating either membership or prefix.
   for(let p=0;p<=events;p++){
    const l=p<events?starts[p]:N,x=rank(mask,pre,l)
    if(d&&x>last){plan[m++]=last;plan[m++]=x;plan[m++]=d}
    if(p<events){
     last=rank(mask,pre,ends[p])
     d-=last-x
     for(let i=l;i<ends[p];i++)if(active(i))d++
    }
   }
   assert(end+d<=base+cap/2)
   function slide(l,r,d){
    id.copyWithin(l+d,l,r)
    if(r-l<threshold){
     for(let j=l+d;j<r+d;j++)full[nf++]=j
     return
    }
    for(let k=0;k<7;k++){
     const w=widths[k]
     A[k].copyWithin((l+d)*w,l*w,r*w)
    }
    moved+=r-l;slides++
   }
   for(let p=0;p<m;p+=3)if(plan[p+2]<0)slide(plan[p],plan[p+1],plan[p+2])
   for(let p=m-3;p>=0;p-=3)if(plan[p+2]>0)slide(plan[p],plan[p+1],plan[p+2])
   for(let p=0;p<events;p++)for(let i=starts[p];i<ends[p];i++){
    const bit=1<<(i&31)
    if(active(i))mask[i>>>5]|=bit
    else mask[i>>>5]&=~bit
   }
  }
  if(rebuild||events){
   pre[0]=base
   for(let j=0;j<W;j++)pre[j+1]=pre[j]+pop(mask[j])
  }
  const next=pre[W]
  assert(next<=base+cap/2)
  if(rebuild){
   let out=base
   for(let i=0;i<N;i++)if(active(i)){id[out]=i;full[nf++]=out++}
  }else{
   for(let p=0;p<events;p++){
    let out=rank(mask,pre,starts[p])
    for(let i=starts[p];i<ends[p];i++)if(active(i)){id[out]=i;full[nf++]=out++}
   }
   for(let j=0;j<dynamic;j++){
    const i=(j*19+f*73)%N
    if(flags[i]===1&&(mask[i>>>5]&(1<<(i&31))))motion[nd++]=rank(mask,pre,i)
   }
  }
  id.fill(-1,next,end)
  if(c)state.lastB=next;else state.lastA=next
 }
 const mid=performance.now()
 assert(nf<=cap&&nd<=cap)
 copy(full,nf,0);copy(motion,nd,4)
 const z=performance.now()
 state.rows.push([Math.round((z-begin)*1000),Math.round((mid-t)*1000),nf,nd,moved,slides])
 return events
  function copy(list,n,start){
  for(let p=0;p<n;p++){
   const j=list[p],i=id[j],x=i*4,y=j*4
   for(let k=start;k<6;k++){
    const a=A[k],b=S[k]
    a[y]=b[x];a[y+1]=b[x+1];a[y+2]=b[x+2];a[y+3]=b[x+3]
   }
   A[6][j]=S[6][i]
  }
 }

}
function runStep(state,limit,threshold,writes,parity,f){
 if(threshold===-2&&dynamic>=14000){
  state.invalid=true
  return step(state,limit,32,writes,parity,f)
 }
 return threshold<0?indexed(state,limit,1,writes,parity,f):step(state,limit,threshold,writes,parity,f)
}
function check(state,cnt){
 const {lastA:a,lastB:b,A,id}=state
assert(a<=cap/2&&b<=cap);assert.deepEqual(cnt,[a,b-cap/2])
  for(let c=0;c<2;c++){
   const base=c*cap/2
   for(let j=0;j<cnt[c];j++)assert.equal(id[base+j],ids[c][j])
   widths.forEach((w,k)=>assert(Buffer.from(A[k].buffer,4*w*base,4*w*cnt[c]).equals(Buffer.from(ref[c][k].buffer,0,4*w*cnt[c]))))
  }
 
}
function median(x){return x.slice().sort((a,b)=>a-b)[x.length>>1]}
function test(span,layout){
 seed=747+span
 const offset=[],parity=new Uint8Array(N)
 for(let p=0;p<span;p++){
  const u=p/(span-1)
  // Gap jitter within ordered cells or four groups of adjacent dirty runs.
  const x=layout==='even'?1000+p*Math.floor(49000/(span-1)):
   layout==='jitter'?1000+Math.floor((p+rand()*.87)*49000/span):
   1000+Math.floor(p*4/span)*13000+Math.floor((p%Math.ceil(span/4))*36)
  offset.push(x)
 }
 const writes=Array.from({length:span?384:0},(_,j)=>{
  const p=j%span,x=offset[p]+Math.floor(j/span)
  parity[x]=+(p%4===1||p%4===2)
  return x
 })
 assert.equal(new Set(writes).size,span?384:0)
 S.forEach(x=>x.fill(0))
 for(let i=0;i<N;i++){
  B[i*4+3]=i%37===0?.5:i%2;D[i*4]=1
  for(let k=0;k<7;k++)if(k!==1)S[k][i*widths[k]+widths[k]-1]=i+k
 }
 const bank=configs.map(alloc)
 for(let f=0;f<36;f++){
  for(let j=writes.length-1;j>0;j--){
   const h=Math.floor(rand()*(j+1)),x=writes[j];writes[j]=writes[h];writes[h]=x
  }
  for(let k=0;k<configs.length;k++){
   const q=(f+(reverse?configs.length-1-k:k))%configs.length
   const [limit,threshold]=configs[q]
   assert.equal(runStep(bank[q],limit,threshold,writes,parity,f),Math.min(span,limit+1))
  }
  const cnt=reference()
  for(const state of bank)check(state,cnt)
 }
 for(let q=0;q<bank.length;q++){
  const rows=bank[q].rows
  console.log('raw',layout,span,configs[q].join('/'),JSON.stringify(rows))
  console.log('med',layout,span,configs[q].join('/'),...rows[0].map((_,j)=>median(rows.slice(12).map(r=>r[j]))))
 }
}

function moving(){
 seed=20261228
 S.forEach(x=>x.fill(0))
 const bank=configs.map(alloc),parity=new Uint8Array(N)
 for(let i=0;i<N;i++){
  D[4*i]=1;B[i*4+3]=i%37===0?.5:i%2
  for(let k=0;k<7;k++)if(k!==1)S[k][i*widths[k]+widths[k]-1]=i+k
 }
 const hist=[0,0,0,0],slots=new Set()
 let last=new Set()
 for(let f=0;f<40;f++){
  if(process.argv.includes('--mixed'))dynamic=(f%8<4?2800:28000)
  slots.clear()
  const n=[1,8,32,33,64,96,128,129,192,384][f%10]
  for(let p=0;p<n;p++){
   const x=p===0&&f%3===0?0:p===n-1&&f%3===1?N-Math.ceil(384/n):Math.floor(rand()*(N-Math.ceil(384/n)))
   for(let j=p;j<384;j+=n)slots.add(x+Math.floor(j/n))
  }
  if(f%10===2)for(let j=0;j<900;j++)slots.add(11+j*59)
  const writes=[...new Set([...last,...slots])]
  for(const i of writes)parity[i]=(f&1)^(+!slots.has(i))
  if(process.argv.includes('--classes'))for(const i of writes)B[i*4+3]=rand()<.025?.5:Math.floor(rand()*2)
  const ordered=writes.slice().sort((a,b)=>a-b)
  const segments=ordered.filter((x,j)=>!j||x>ordered[j-1]+1).length
  hist[segments<=32?0:segments<=128?1:segments<=384?2:3]++
  for(let k=0;k<bank.length;k++){
   const q=(f+(reverse?configs.length-1-k:k))%configs.length
   const [limit,threshold]=configs[q]
   assert.equal(runStep(bank[q],limit,threshold,writes,parity,f),Math.min(limit+1,segments))
  }
  const cnt=reference()
  for(let q=0;q<bank.length;q++){
   try{check(bank[q],cnt)}catch(err){
    if(!process.argv.includes("--fault")||q!==3||f!==8)throw err
    console.log('negative caught',f,q,err.message.slice(0,100))
    return
   }
  }
  last=new Set(slots)
 }
 assert(!process.argv.includes('--fault'))
 console.log('recovery passed',hist)
}
moving()


}else if(process.argv.includes('--ext')){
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

const cap=N*9/8
const bits=new Uint32Array(N/32)
function ranges(starts,ends,limit){
 let prev=0,n=0
 for(let j=0;j<bits.length;j++){
  const w=bits[j]
  let diff=w^((w<<1)|prev)
  prev=w>>>31
  while(diff){
   const bit=diff&-diff,i=j*32+31-Math.clz32(bit)
   if(w&bit){if(n===limit)return limit+1;starts[n++]=i}
   else ends[n-1]=i
   diff^=bit
  }
 }
 if(prev)ends[n-1]=N
 return n
}

const configs=[[384,32],[384,-1],[768,-1],[768,-2]]
let dynamic=Number(process.argv.find(a=>a.startsWith('--dyn='))?.slice(6)??2800)
assert(dynamic>=0&&dynamic<=N&&Number.isInteger(dynamic))
const reverse=process.argv.includes('--reverse')
function alloc(){
 return {mask:[new Uint32Array(W),new Uint32Array(W)],pre:[new Uint16Array(W+1),new Uint16Array(W+1)],lastA:0,lastB:cap/2,id:new Int32Array(cap).fill(-1),
   A:widths.map(w=>new Uint32Array(cap*w)),rows:[]}
}
const starts=new Int32Array(769),ends=new Int32Array(769),plan=new Int32Array(3*769)
const full=new Int32Array(cap),motion=new Int32Array(cap)
function step(state,limit,threshold,writes,parity,f){
 const {id,A,lastA,lastB}=state
 function copy(list,n,start){
  for(let p=0;p<n;p++){
   const j=list[p],i=id[j],x=i*4,y=j*4
   for(let k=start;k<6;k++){
    const a=A[k],b=S[k]
    a[y]=b[x];a[y+1]=b[x+1];a[y+2]=b[x+2];a[y+3]=b[x+3]
   }
   A[6][j]=S[6][i]
  }
 }
  const pre=performance.now()
  flags.fill(0)
  bits.fill(0)
  for(let j=0;j<writes.length;j++){
   const i=writes[j],p=parity[i]
   D[4*i]=(f+p)&1
   flags[i]=2;S[0][4*i]=f
   bits[i>>>5]|=1<<(i&31)
  }
  for(let j=0;j<dynamic;j++){
   const i=(j*19+f*73)%N
   flags[i]||=1;S[4][4*i]=f;S[5][4*i]=f+1;S[6][i]=f+2
  }
  let nf=0,nd=0,a=0,b=cap/2
  function emit(i,j){
   if(id[j]!==i||flags[i]===2){id[j]=i;full[nf++]=j}
   else if(flags[i])motion[nd++]=j
  }
  const t=performance.now(),overhead=t-pre
  const events=ranges(starts,ends,limit)
  let moved=0,slides=0
  if(f&&events<=limit){
   let n=events
   for(let c=0;c<2;c++){
    const base=c*cap/2,end=c?lastB:lastA
    function rank(i){
     let l=base,r=end
     while(l<r){const m=(l+r)>>>1;if(id[m]<i)l=m+1;else r=m}
     return l
    }
    function size(i,stop){
     let count=0
     for(let j=i;j<stop;j++)if(D[j*4]>0&&!(c?B[j*4+3]>.5:B[j*4+3]<.5))count++
     return count
    }
    let d=0,last=base,m=0
    for(let p=0;p<=n;p++){
     const x=p<n?rank(starts[p]):end
     if(d&&x-last>=threshold){
      plan[m++]=last;plan[m++]=x;plan[m++]=d
     }
     if(p<n){
      last=rank(ends[p])
      d+=size(starts[p],ends[p])-(last-x)
     }
    }
    assert(end+d<=base+cap/2)
    function slide(l,r,d){
     if(!d||l===r)return
     id.copyWithin(l+d,l,r)
     for(let k=0;k<7;k++){
      const m=widths[k]
      A[k].copyWithin((l+d)*m,l*m,r*m)
     }
     slides++;moved+=r-l
    }
    for(let p=0;p<m;p+=3)if(plan[p+2]<0)slide(plan[p],plan[p+1],plan[p+2])
    for(let p=m-3;p>=0;p-=3)if(plan[p+2]>0)slide(plan[p],plan[p+1],plan[p+2])
   }
  }
  const mid=performance.now()
  for(let i=0;i<N;i++)if(D[4*i]>0){
   if(!(B[4*i+3]<.5))emit(i,a++)
   if(!(B[4*i+3]>.5))emit(i,b++)
  }
 {id.fill(-1,a,lastA);id.fill(-1,b,lastB)}state.lastA=a;state.lastB=b
  const u=performance.now();copy(full,nf,0)
  const v=performance.now();copy(motion,nd,4)
  const z=performance.now()

  state.rows.push([Math.round((z-pre)*1000),Math.round((mid-t)*1000),nf,nd,moved,slides])
  return events
}

const W=N>>>5
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}
function indexed(state,limit,threshold,writes,parity,f){
 const {id,A,lastA,lastB}=state
 const begin=performance.now()
 flags.fill(0);bits.fill(0)
 for(let j=0;j<writes.length;j++){
  const i=writes[j]
  D[i*4]=(f+parity[i])&1
  flags[i]=2;S[0][4*i]=f
  bits[i>>>5]|=1<<(i&31)
 }
 for(let j=0;j<dynamic;j++){
  const i=(j*19+f*73)%N
  flags[i]||=1;S[4][4*i]=f;S[5][4*i]=f+1;S[6][i]=f+2
 }
 const t=performance.now(),events=ranges(starts,ends,limit)
 let nf=0,nd=0,moved=0,slides=0
 const rebuild=!f||events>limit
 if(state.invalid&&!rebuild){
  for(let c=0;c<2;c++){
   const mask=state.mask[c],pre=state.pre[c]
   const base=c*cap/2,end=c?lastB:lastA
   mask.fill(0)
   for(let j=base;j<end;j++){
    const i=id[j]
    mask[i>>>5]|=1<<(i&31)
   }
   pre[0]=base
   for(let j=0;j<W;j++)pre[j+1]=pre[j]+pop(mask[j])
  }
 }
 state.invalid=false
 for(let c=0;c<2;c++){
  const mask=state.mask[c],pre=state.pre[c],base=c*cap/2,end=c?lastB:lastA
  function active(i){
   const v=B[i*4+3]
   return D[i*4]>0&&!(c?v>.5:v<.5)
  }
  if(rebuild){
   mask.fill(0)
   for(let i=0;i<N;i++)if(active(i))mask[i>>>5]|=1<<(i&31)
  }else if(events){
   let m=0,last=base,d=0
   // Compute all old ranks before mutating either membership or prefix.
   for(let p=0;p<=events;p++){
    const l=p<events?starts[p]:N,x=rank(mask,pre,l)
    if(d&&x>last){plan[m++]=last;plan[m++]=x;plan[m++]=d}
    if(p<events){
     last=rank(mask,pre,ends[p])
     d-=last-x
     for(let i=l;i<ends[p];i++)if(active(i))d++
    }
   }
   assert(end+d<=base+cap/2)
   function slide(l,r,d){
    id.copyWithin(l+d,l,r)
    if(r-l<threshold){
     for(let j=l+d;j<r+d;j++)full[nf++]=j
     return
    }
    for(let k=0;k<7;k++){
     const w=widths[k]
     A[k].copyWithin((l+d)*w,l*w,r*w)
    }
    moved+=r-l;slides++
   }
   for(let p=0;p<m;p+=3)if(plan[p+2]<0)slide(plan[p],plan[p+1],plan[p+2])
   for(let p=m-3;p>=0;p-=3)if(plan[p+2]>0)slide(plan[p],plan[p+1],plan[p+2])
   for(let p=0;p<events;p++)for(let i=starts[p];i<ends[p];i++){
    const bit=1<<(i&31)
    if(active(i))mask[i>>>5]|=bit
    else mask[i>>>5]&=~bit
   }
  }
  if(rebuild||events){
   pre[0]=base
   for(let j=0;j<W;j++)pre[j+1]=pre[j]+pop(mask[j])
  }
  const next=pre[W]
  assert(next<=base+cap/2)
  if(rebuild){
   let out=base
   for(let i=0;i<N;i++)if(active(i)){id[out]=i;full[nf++]=out++}
  }else{
   for(let p=0;p<events;p++){
    let out=rank(mask,pre,starts[p])
    for(let i=starts[p];i<ends[p];i++)if(active(i)){id[out]=i;full[nf++]=out++}
   }
   for(let j=0;j<dynamic;j++){
    const i=(j*19+f*73)%N
    if(flags[i]===1&&(mask[i>>>5]&(1<<(i&31))))motion[nd++]=rank(mask,pre,i)
   }
  }
  id.fill(-1,next,end)
  if(c)state.lastB=next;else state.lastA=next
 }
 const mid=performance.now()
 assert(nf<=cap&&nd<=cap)
 copy(full,nf,0);copy(motion,nd,4)
 const z=performance.now()
 state.rows.push([Math.round((z-begin)*1000),Math.round((mid-t)*1000),nf,nd,moved,slides])
 return events
  function copy(list,n,start){
  for(let p=0;p<n;p++){
   const j=list[p],i=id[j],x=i*4,y=j*4
   for(let k=start;k<6;k++){
    const a=A[k],b=S[k]
    a[y]=b[x];a[y+1]=b[x+1];a[y+2]=b[x+2];a[y+3]=b[x+3]
   }
   A[6][j]=S[6][i]
  }
 }

}
function runStep(state,limit,threshold,writes,parity,f){
 if(threshold===-2&&dynamic>=14000){
  state.invalid=true
  return step(state,limit,32,writes,parity,f)
 }
 return threshold<0?indexed(state,limit,1,writes,parity,f):step(state,limit,threshold,writes,parity,f)
}
function check(state,cnt){
 const {lastA:a,lastB:b,A,id}=state
assert(a<=cap/2&&b<=cap);assert.deepEqual(cnt,[a,b-cap/2])
  for(let c=0;c<2;c++){
   const base=c*cap/2
   for(let j=0;j<cnt[c];j++)assert.equal(id[base+j],ids[c][j])
   widths.forEach((w,k)=>assert(Buffer.from(A[k].buffer,4*w*base,4*w*cnt[c]).equals(Buffer.from(ref[c][k].buffer,0,4*w*cnt[c]))))
  }
 
}
function median(x){return x.slice().sort((a,b)=>a-b)[x.length>>1]}
function test(span,layout){
 seed=747+span
 const offset=[],parity=new Uint8Array(N)
 for(let p=0;p<span;p++){
  const u=p/(span-1)
  // Gap jitter within ordered cells or four groups of adjacent dirty runs.
  const x=layout==='even'?1000+p*Math.floor(49000/(span-1)):
   layout==='jitter'?1000+Math.floor((p+rand()*.87)*49000/span):
   1000+Math.floor(p*4/span)*13000+Math.floor((p%Math.ceil(span/4))*36)
  offset.push(x)
 }
 const writes=Array.from({length:span?384:0},(_,j)=>{
  const p=j%span,x=offset[p]+Math.floor(j/span)
  parity[x]=+(p%4===1||p%4===2)
  return x
 })
 assert.equal(new Set(writes).size,span?384:0)
 S.forEach(x=>x.fill(0))
 for(let i=0;i<N;i++){
  B[i*4+3]=i%37===0?.5:i%2;D[i*4]=1
  for(let k=0;k<7;k++)if(k!==1)S[k][i*widths[k]+widths[k]-1]=i+k
 }
 const bank=configs.map(alloc)
 for(let f=0;f<36;f++){
  for(let j=writes.length-1;j>0;j--){
   const h=Math.floor(rand()*(j+1)),x=writes[j];writes[j]=writes[h];writes[h]=x
  }
  for(let k=0;k<configs.length;k++){
   const q=(f+(reverse?configs.length-1-k:k))%configs.length
   const [limit,threshold]=configs[q]
   assert.equal(runStep(bank[q],limit,threshold,writes,parity,f),Math.min(span,limit+1))
  }
  const cnt=reference()
  for(const state of bank)check(state,cnt)
 }
 for(let q=0;q<bank.length;q++){
  const rows=bank[q].rows
  console.log('raw',layout,span,configs[q].join('/'),JSON.stringify(rows))
  console.log('med',layout,span,configs[q].join('/'),...rows[0].map((_,j)=>median(rows.slice(12).map(r=>r[j]))))
 }
}

function moving(){
 seed=20261228
 S.forEach(x=>x.fill(0))
 const bank=configs.map(alloc),parity=new Uint8Array(N)
 for(let i=0;i<N;i++){
  D[4*i]=1;B[i*4+3]=i%37===0?.5:i%2
  for(let k=0;k<7;k++)if(k!==1)S[k][i*widths[k]+widths[k]-1]=i+k
 }
 const hist=[0,0,0,0],slots=new Set()
 let last=new Set()
 for(let f=0;f<160;f++){
  if(process.argv.includes('--mixed'))dynamic=(f%8<4?2800:28000)
  slots.clear()
  const n=[1,8,32,33,64,96,128,129,192,384][f%10]
  for(let p=0;p<n;p++){
   const x=p===0&&f%3===0?0:p===n-1&&f%3===1?N-Math.ceil(384/n):Math.floor(rand()*(N-Math.ceil(384/n)))
   for(let j=p;j<384;j+=n)slots.add(x+Math.floor(j/n))
  }
  const writes=[...new Set([...last,...slots])]
  for(const i of writes)parity[i]=(f&1)^(+!slots.has(i))
  if(process.argv.includes('--classes'))for(const i of writes)B[i*4+3]=rand()<.025?.5:Math.floor(rand()*2)
  const ordered=writes.slice().sort((a,b)=>a-b)
  const segments=ordered.filter((x,j)=>!j||x>ordered[j-1]+1).length
  hist[segments<=32?0:segments<=128?1:segments<=384?2:3]++
  for(let k=0;k<bank.length;k++){
   const q=(f+(reverse?configs.length-1-k:k))%configs.length
   const [limit,threshold]=configs[q]
   assert.equal(runStep(bank[q],limit,threshold,writes,parity,f),Math.min(limit+1,segments))
  }
  const cnt=reference()
  for(const state of bank)check(state,cnt)
  last=new Set(slots)
 }
 for(let q=0;q<bank.length;q++){
  const rows=bank[q].rows.map(x=>x[0]),sorted=rows.slice(16).sort((a,b)=>a-b)
  console.log('moveUs',configs[q].join('/'),sorted[72],sorted[136],JSON.stringify(rows))
 }
 console.log('moving checked',bank.length*160,'by range count',JSON.stringify(hist))
}
if(process.argv.includes('--moving'))moving()
else for(const layout of ['even','jitter','cluster'])for(const span of [0,32,96,384])if(span||layout==='even')test(span,layout)




}else {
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

const cap=N*9/8
const bits=new Uint32Array(N/32)
function ranges(starts,ends,limit){
 let prev=0,n=0
 for(let j=0;j<bits.length;j++){
  const w=bits[j]
  let diff=w^((w<<1)|prev)
  prev=w>>>31
  while(diff){
   const bit=diff&-diff,i=j*32+31-Math.clz32(bit)
   if(w&bit){if(n===limit)return limit+1;starts[n++]=i}
   else ends[n-1]=i
   diff^=bit
  }
 }
 if(prev)ends[n-1]=N
 return n
}

const configs=[[384,32],[384,-1],[384,-32]]
const dynamic=Number(process.argv.find(a=>a.startsWith('--dyn='))?.slice(6)??2800)
assert(dynamic>=0&&dynamic<=N&&Number.isInteger(dynamic))
const reverse=process.argv.includes('--reverse')
function alloc(){
 return {mask:[new Uint32Array(W),new Uint32Array(W)],pre:[new Uint16Array(W+1),new Uint16Array(W+1)],lastA:0,lastB:cap/2,id:new Int32Array(cap).fill(-1),
   A:widths.map(w=>new Uint32Array(cap*w)),rows:[]}
}
const starts=new Int32Array(385),ends=new Int32Array(385),plan=new Int32Array(3*385)
const full=new Int32Array(cap),motion=new Int32Array(cap)
function step(state,limit,threshold,writes,parity,f){
 const {id,A,lastA,lastB}=state
 function copy(list,n,start){
  for(let p=0;p<n;p++){
   const j=list[p],i=id[j],x=i*4,y=j*4
   for(let k=start;k<6;k++){
    const a=A[k],b=S[k]
    a[y]=b[x];a[y+1]=b[x+1];a[y+2]=b[x+2];a[y+3]=b[x+3]
   }
   A[6][j]=S[6][i]
  }
 }
  const pre=performance.now()
  flags.fill(0)
  bits.fill(0)
  for(let j=0;j<writes.length;j++){
   const i=writes[j],p=parity[i]
   D[4*i]=(f+p)&1
   flags[i]=2;S[0][4*i]=f
   bits[i>>>5]|=1<<(i&31)
  }
  for(let j=0;j<dynamic;j++){
   const i=(j*19+f*73)%N
   flags[i]||=1;S[4][4*i]=f;S[5][4*i]=f+1;S[6][i]=f+2
  }
  let nf=0,nd=0,a=0,b=cap/2
  function emit(i,j){
   if(id[j]!==i||flags[i]===2){id[j]=i;full[nf++]=j}
   else if(flags[i])motion[nd++]=j
  }
  const t=performance.now(),overhead=t-pre
  const events=ranges(starts,ends,limit)
  let moved=0,slides=0
  if(f&&events<=limit){
   let n=events
   for(let c=0;c<2;c++){
    const base=c*cap/2,end=c?lastB:lastA
    function rank(i){
     let l=base,r=end
     while(l<r){const m=(l+r)>>>1;if(id[m]<i)l=m+1;else r=m}
     return l
    }
    function size(i,stop){
     let count=0
     for(let j=i;j<stop;j++)if(D[j*4]>0&&!(c?B[j*4+3]>.5:B[j*4+3]<.5))count++
     return count
    }
    let d=0,last=base,m=0
    for(let p=0;p<=n;p++){
     const x=p<n?rank(starts[p]):end
     if(d&&x-last>=threshold){
      plan[m++]=last;plan[m++]=x;plan[m++]=d
     }
     if(p<n){
      last=rank(ends[p])
      d+=size(starts[p],ends[p])-(last-x)
     }
    }
    assert(end+d<=base+cap/2)
    function slide(l,r,d){
     if(!d||l===r)return
     id.copyWithin(l+d,l,r)
     for(let k=0;k<7;k++){
      const m=widths[k]
      A[k].copyWithin((l+d)*m,l*m,r*m)
     }
     slides++;moved+=r-l
    }
    for(let p=0;p<m;p+=3)if(plan[p+2]<0)slide(plan[p],plan[p+1],plan[p+2])
    for(let p=m-3;p>=0;p-=3)if(plan[p+2]>0)slide(plan[p],plan[p+1],plan[p+2])
   }
  }
  const mid=performance.now()
  for(let i=0;i<N;i++)if(D[4*i]>0){
   if(!(B[4*i+3]<.5))emit(i,a++)
   if(!(B[4*i+3]>.5))emit(i,b++)
  }
 {id.fill(-1,a,lastA);id.fill(-1,b,lastB)}state.lastA=a;state.lastB=b
  const u=performance.now();copy(full,nf,0)
  const v=performance.now();copy(motion,nd,4)
  const z=performance.now()

  state.rows.push([Math.round((z-pre)*1000),Math.round((mid-t)*1000),nf,nd,moved,slides])
  return events
}

const W=N>>>5
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}
function indexed(state,threshold,writes,parity,f){
 const {id,A,lastA,lastB}=state
 const begin=performance.now()
 flags.fill(0);bits.fill(0)
 for(let j=0;j<writes.length;j++){
  const i=writes[j]
  D[i*4]=(f+parity[i])&1
  flags[i]=2;S[0][4*i]=f
  bits[i>>>5]|=1<<(i&31)
 }
 for(let j=0;j<dynamic;j++){
  const i=(j*19+f*73)%N
  flags[i]||=1;S[4][4*i]=f;S[5][4*i]=f+1;S[6][i]=f+2
 }
 const t=performance.now(),events=ranges(starts,ends,384)
 let nf=0,nd=0,moved=0,slides=0
 const rebuild=!f||events>384
 for(let c=0;c<2;c++){
  const mask=state.mask[c],pre=state.pre[c],base=c*cap/2,end=c?lastB:lastA
  function active(i){
   const v=B[i*4+3]
   return D[i*4]>0&&!(c?v>.5:v<.5)
  }
  if(rebuild){
   mask.fill(0)
   for(let i=0;i<N;i++)if(active(i))mask[i>>>5]|=1<<(i&31)
  }else if(events){
   let m=0,last=base,d=0
   // Compute all old ranks before mutating either membership or prefix.
   for(let p=0;p<=events;p++){
    const l=p<events?starts[p]:N,x=rank(mask,pre,l)
    if(d&&x>last){plan[m++]=last;plan[m++]=x;plan[m++]=d}
    if(p<events){
     last=rank(mask,pre,ends[p])
     d-=last-x
     for(let i=l;i<ends[p];i++)if(active(i))d++
    }
   }
   assert(end+d<=base+cap/2)
   function slide(l,r,d){
    id.copyWithin(l+d,l,r)
    if(r-l<threshold){
     for(let j=l+d;j<r+d;j++)full[nf++]=j
     return
    }
    for(let k=0;k<7;k++){
     const w=widths[k]
     A[k].copyWithin((l+d)*w,l*w,r*w)
    }
    moved+=r-l;slides++
   }
   for(let p=0;p<m;p+=3)if(plan[p+2]<0)slide(plan[p],plan[p+1],plan[p+2])
   for(let p=m-3;p>=0;p-=3)if(plan[p+2]>0)slide(plan[p],plan[p+1],plan[p+2])
   for(let p=0;p<events;p++)for(let i=starts[p];i<ends[p];i++){
    const bit=1<<(i&31)
    if(active(i))mask[i>>>5]|=bit
    else mask[i>>>5]&=~bit
   }
  }
  if(rebuild||events){
   pre[0]=base
   for(let j=0;j<W;j++)pre[j+1]=pre[j]+pop(mask[j])
  }
  const next=pre[W]
  assert(next<=base+cap/2)
  if(rebuild){
   let out=base
   for(let i=0;i<N;i++)if(active(i)){id[out]=i;full[nf++]=out++}
  }else{
   for(let p=0;p<events;p++){
    let out=rank(mask,pre,starts[p])
    for(let i=starts[p];i<ends[p];i++)if(active(i)){id[out]=i;full[nf++]=out++}
   }
   for(let j=0;j<dynamic;j++){
    const i=(j*19+f*73)%N
    if(flags[i]===1&&(mask[i>>>5]&(1<<(i&31))))motion[nd++]=rank(mask,pre,i)
   }
  }
  id.fill(-1,next,end)
  if(c)state.lastB=next;else state.lastA=next
 }
 const mid=performance.now()
 assert(nf<=cap&&nd<=cap)
 copy(full,nf,0);copy(motion,nd,4)
 const z=performance.now()
 state.rows.push([Math.round((z-begin)*1000),Math.round((mid-t)*1000),nf,nd,moved,slides])
 return events
  function copy(list,n,start){
  for(let p=0;p<n;p++){
   const j=list[p],i=id[j],x=i*4,y=j*4
   for(let k=start;k<6;k++){
    const a=A[k],b=S[k]
    a[y]=b[x];a[y+1]=b[x+1];a[y+2]=b[x+2];a[y+3]=b[x+3]
   }
   A[6][j]=S[6][i]
  }
 }

}
function runStep(state,limit,threshold,writes,parity,f){
 return threshold<0?indexed(state,-threshold,writes,parity,f):step(state,limit,threshold,writes,parity,f)
}
function check(state,cnt){
 const {lastA:a,lastB:b,A,id}=state
assert(a<=cap/2&&b<=cap);assert.deepEqual(cnt,[a,b-cap/2])
  for(let c=0;c<2;c++){
   const base=c*cap/2
   for(let j=0;j<cnt[c];j++)assert.equal(id[base+j],ids[c][j])
   widths.forEach((w,k)=>assert(Buffer.from(A[k].buffer,4*w*base,4*w*cnt[c]).equals(Buffer.from(ref[c][k].buffer,0,4*w*cnt[c]))))
  }
 
}
function median(x){return x.slice().sort((a,b)=>a-b)[x.length>>1]}
function test(span,layout){
 seed=747+span
 const offset=[],parity=new Uint8Array(N)
 for(let p=0;p<span;p++){
  const u=p/(span-1)
  // Gap jitter within ordered cells or four groups of adjacent dirty runs.
  const x=layout==='even'?1000+p*Math.floor(49000/(span-1)):
   layout==='jitter'?1000+Math.floor((p+rand()*.87)*49000/span):
   1000+Math.floor(p*4/span)*13000+Math.floor((p%Math.ceil(span/4))*36)
  offset.push(x)
 }
 const writes=Array.from({length:span?384:0},(_,j)=>{
  const p=j%span,x=offset[p]+Math.floor(j/span)
  parity[x]=+(p%4===1||p%4===2)
  return x
 })
 assert.equal(new Set(writes).size,span?384:0)
 S.forEach(x=>x.fill(0))
 for(let i=0;i<N;i++){
  B[i*4+3]=i%37===0?.5:i%2;D[i*4]=1
  for(let k=0;k<7;k++)if(k!==1)S[k][i*widths[k]+widths[k]-1]=i+k
 }
 const bank=configs.map(alloc)
 for(let f=0;f<36;f++){
  for(let j=writes.length-1;j>0;j--){
   const h=Math.floor(rand()*(j+1)),x=writes[j];writes[j]=writes[h];writes[h]=x
  }
  for(let k=0;k<configs.length;k++){
   const q=(f+(reverse?configs.length-1-k:k))%configs.length
   const [limit,threshold]=configs[q]
   assert.equal(runStep(bank[q],limit,threshold,writes,parity,f),Math.min(span,limit+1))
  }
  const cnt=reference()
  for(const state of bank)check(state,cnt)
 }
 for(let q=0;q<bank.length;q++){
  const rows=bank[q].rows
  console.log('raw',layout,span,configs[q].join('/'),JSON.stringify(rows))
  console.log('med',layout,span,configs[q].join('/'),...rows[0].map((_,j)=>median(rows.slice(12).map(r=>r[j]))))
 }
}

function moving(){
 seed=20261228
 S.forEach(x=>x.fill(0))
 const bank=configs.map(alloc),parity=new Uint8Array(N)
 for(let i=0;i<N;i++){
  D[4*i]=1;B[i*4+3]=i%37===0?.5:i%2
  for(let k=0;k<7;k++)if(k!==1)S[k][i*widths[k]+widths[k]-1]=i+k
 }
 const hist=[0,0,0,0],slots=new Set()
 let last=new Set()
 for(let f=0;f<160;f++){
  slots.clear()
  const n=[1,8,32,33,64,96,128,129,192,384][f%10]
  for(let p=0;p<n;p++){
   const x=p===0&&f%3===0?0:p===n-1&&f%3===1?N-Math.ceil(384/n):Math.floor(rand()*(N-Math.ceil(384/n)))
   for(let j=p;j<384;j+=n)slots.add(x+Math.floor(j/n))
  }
  const writes=[...new Set([...last,...slots])]
  for(const i of writes)parity[i]=(f&1)^(+!slots.has(i))
  if(process.argv.includes('--classes'))for(const i of writes)B[i*4+3]=rand()<.025?.5:Math.floor(rand()*2)
  const ordered=writes.slice().sort((a,b)=>a-b)
  const segments=ordered.filter((x,j)=>!j||x>ordered[j-1]+1).length
  hist[segments<=32?0:segments<=128?1:segments<=384?2:3]++
  for(let k=0;k<bank.length;k++){
   const q=(f+(reverse?configs.length-1-k:k))%configs.length
   const [limit,threshold]=configs[q]
   assert.equal(runStep(bank[q],limit,threshold,writes,parity,f),Math.min(limit+1,segments))
  }
  const cnt=reference()
  for(const state of bank)check(state,cnt)
  last=new Set(slots)
 }
 for(let q=0;q<bank.length;q++){
  const rows=bank[q].rows.map(x=>x[0]),sorted=rows.slice(16).sort((a,b)=>a-b)
  console.log('moveUs',configs[q].join('/'),sorted[72],sorted[136],JSON.stringify(rows))
 }
 console.log('moving checked',bank.length*160,'by range count',JSON.stringify(hist))
}
if(process.argv.includes('--moving'))moving()
else for(const layout of ['even','jitter','cluster'])for(const span of [0,32,96,384])if(span||layout==='even')test(span,layout)




}
function logs(){return 'H4sIAAAAAAACA9S9ybYsS3KeN8dT5ANsUN43AzwGR7UwIMESCYksrFVoBL697Ps9MjMa81vnEqOixOI9O9IjvDG33uz/u7/7u9cf//1f0gjhb//2z3/8tz/++Z//+J/+5d//5fV3f/d3f/Nvqfwn+//D63/+45/+9d9f/97K34T/VKb+Tw9x9tZ7ezl/it/fzVTLLHEW+119pb/hfz//FfR/YpkhxhbT/UGdLZRWyng5f4p/87/+6d/++J//+ZVH+b9yesU5wqvGGF5/qCnn8TNTST+x9mD/22b7qTUF+5/RfvoM/SeNWn7yTOOnxFF/4szxZ8T6U2psPzOHnxhL/UkxtZ9UR/+JqcyflEv7yd1+llOzp6FG+8TMNryVnxiifWvaZ2LLPBjhJ/Xef5iW/a3Z05jtf3qzp6HY3xIjkj1NjZ8Mm0ltpf+0mG12KQ77nc19faO3zAvmT8zV/lZKtFXE+ZNt8j9l2NMcgo1o1Waaps252kJzmfa3zBJashfUaoufY9jibaUp2LJym/bS1Oyl0xYdO68fodhTTS3Ym0vrP8V24qfMZN+NMbJ8+120PcizDPvbtC3J9mbtf+rRljD4kJGAvT6wp/YC+3hg+czPfmL7yv9ke1W2fWk1FTsSW5FNLbGnlQeDtdk/S2L5tpNpdJt9sRXVNpguL2gsISR7WtnsZkcco54OzrJkRujYg02NfTnmwjCOe9S09jkFzig3dsheUCfTaMwgM+fKySTbiLW7lVNtXftsG2aE+lPHtP+aETpgN9i6OHq219jO2BuKzW1EntgBZzthW3XUQmxIEk0ZDcTMumK3f2Y7BqMIe+uY9pOps5haEkTUq6jdpj8iG80Im1HJdjSxs/nVSCKHVv/+fHX+Nr5iyPFl9yq9/lDsHOaPLSfZwGafSmxNnmyS7bzoYTKjYJOJBcowkimcZP5hexobU+zSNCOLbtOG/gf7wWRE6pX5JQ2yAZ1X9MzWGfnYQdmnip3WCNBp5Vppi4PRn9H9+IG6u9Fmg6Ijl9hmYDvB0dv7f7idzeZa7XstzJ9RbcqhHdRf7ILMZpeGWQ9uS+eLzV487fu52eKgicx1SoV3Vai82pvtDXAUI6DOAXAxGZdK1zVgV2w6dbC+GWwx0a5ft+/UPm1jtGCj3mI00O3xsOMtoSeOPOtfdRT9biRuYmfptXIF4C22CRUSK+xaNIbz021BUHzLsCebRLej7vAH46c/fbB33A19mr83I4Bh85n2PQ5de9WNBXVu7UjGqbipYdhfjEaNmRuthfc4WCrLrsYzO5cqLvrkFjGs2d8bpG6vth2yd9gJNl3iqN2zG8X7py2ZY56dw4EjcWHhxEZ3LN5IBDKzc2s2WPw0GHX3xhlBBfZdY5L2Ux5zqW33f6ZR4LALxGfE9KtR8hTPP5G8vUQkbzv7Sn1kI/kwudGsz5iwnb6tXCTOOdk1sj1Ido6ReWlpKdovBstuwRgAU4s6NVhnYUFRnEr/xT2uQVyJ6dlAfh6544XTss23ew2T1c4nIws7aNbS7ebxgVbh4cbrB0zaDtQ2gKtY4SJ8HMkxhg2AY81FOkEn1IeN6Hasxubsv3iriUJbgS3cJoKUsPdOLmbh4IwL2Ss5KxjzgGIqB8tNDJIddud6qqIM+xRv73nJENsM2ztbc7NPwYy5oyYIeCP0ZJMfdlQxiXvYnwfytBkdjNq02B774lHG7voPa0jIzSRuP205wy7o4EJMCMzmkyq3LNk8x9QVgcnZZjakajBCT9M4j+0UbMg2Gvli52JLRtB342+Tiwy76gnelZlRF2tpMJ0oadhh0lwQaPogcskcsZXI9DiWyTWcJkBSGXnxS/bE5OpY0oULJsI3SoIUkvi97SMUw/lyje26oY2JG8FJmLidYUC08Fa4QtSy2X47WF0Su1z2c31o8agOq+N6lnilfdOUjCBfNqlpmlJoxnJKSWOpNomdZy/ZlxoRlXYYCDT7LxPKiLGsc+y22DqR7TC/YDvMLbLPwUyZWYJyINTW9C8kJwIlV66zLWxIHRpvfYVTnhGKk+SzfyBAuCLIPilBjQ2YulZQqwgNrhdgZGzQhK0zSXvSkSZobzalDteKIjCxfHQPEwL2CV0B9Cbbw4yCKHUGkZGqdECRm61TApT52U5DxcZbUb00CSMTjpmNR2RntM3GsZUcxeVmQeVKH81vHHJdP5ywaiSTFDudLKSXuFhJbJKrYfcKXr3YswSf0VCWIAgHVXCzlvoGIUKkRr5jMSiU3WjajW0L9GNHkroxAgi4wVqQBbw7wkcGD0TBXAF7azKGIb6E7tiyJDT73WCQXOpiK+KqzQrdRbGgQ7Qjt0Y/FFcY0tTBMGFx2aVNaLd4HWLXyMYuu01t2Kek6wxb8hon9QDJLj2wSitGCNjXUIeltRVtCf+0my/q/8c//ffXP/yPP/7D//vH//ZqJbz+6/9+/fm//Om///H1D//0r3/6l9cfjDCgNE737//m77420V+pKWQ6x8s044FwC8ZV7Jg5P3gxojwhqQsCL0uZTZJ/QTLediEhN2FKhVOBhWXI1nRhWU1YLXZ9cxpYBSiXFZGW4UJoxKnUt8Ya0EAQMaknzBQj7lLQ06RSoUtK4plazOWCXcEmjfTRsGEbzWi/DPtJQUExSc1tRFvIjIDxi30avWA8LcGFmQJ7EGtfFoCJA+OreXGByIW336He27WyWTU06rm4phY40Soz3CCFsiw/u695XU9jDNGmAqFVmC6cLcL1A/9VJHVkTmFVYgRoZSVnTQdtT5q6tGlWgVqve2eqOVq3ZLAttKDdGD+2wxjMC+YOl7fT7UvdNJn8NhDMlrOVINHXTZcxGfUAKw4u1pLsisYLUDzRXQbsWrwTXm9T5vpi8zQNk/IdxcgOoWJ3FCnBqWsGrYotyogtSwm1W/leaRmoLoELLGHFSsWAbV+QkuXQcmG8CZU4TvFh/qvxAIm/jhmzzQ5NotZ+MhJ0a2RolJAR8xAV70MrWrInYX+VdmiHsoVsanqp7bVxsrsZZArRqxqVm1icmGPV/o+9HyMPu8OGMA/OA1tNhCvHgJkGRtwhHawUOstSK5DeCO1hEzObD8GDM4ATNpEhBwGCVDo1JqbZFchLI0+UtIg5XWQUoUDZl00XRK+yQY1rwqn2htLFynAa2AWxuaKuwF8hFlPpDhGDRiAhpn1GD29SR203JZT4ESZ/t1F9SEhm6dFoLBUp043bVlslVwcpPZFeKKl2ISHxaVcvwy6GnTOWTmWLgknEjky1ezrslx3by+5dlW3NKWMdRXQ0M5lZww/uh555D1fLZloHzACFLqKjVU42IMzT0o+Qo102TeEGIY0LikzCnIrr0CqLFAU2GW+205g2mgaiCzmGDi7bi8sBuzMat+mwTWgUtenyoMCZKJR6PrX6lpO2ypSbqgU2BDKUULHqpBdGGbdFlt+cPA2yxSoseDS0qSalE+OUneCw0NHlopDaVCY0BMPj1sBDpeCjSGN7MHsIqEOJtva7zTN7fxnzakiFgkKRbUCBW2dsWqMy6Mg+gcqSmHBeikKWbpRl0ieRphinbAO7Vz/cf47W7CTI1pjDgCS5gBG9f1F0W7p7gSjQZ1l8koJdjMZrCVI8h2xGLL+ujTe+ktesTLOvS8tq0sNNteJu5UW2ti2cr1iAFAV5FIy/yiyxbzaszYSPry/7y3hXPdi6sadl1VVZT7waC4R/cB0yirtoyxgIB9JkE0pD/kEG4O3DGpIKghtt6awwXNYDyzMdAA/kDwQlPwlWqkkI+Z8i+qEU/TRR0Q6vX8POxSUmOcfbZE7VjmsQWwJvAzttioYMCknOiGgyCVhlaHdOtskXCCnWRWedpUPOi8hNzcKckgst6GazJvu/UrixbyrXUcr44Qab0g05ANFy1EXTEiBulG/jvfxlHtqpGRJGTzbr3kSzeZmUcLSIRI08m1KPZfQlWW/L1QMzaFJ2ObyMVwWnBVp8x68388PGCSG9jPml1x+Mu8uDkPkpi09FDkyMEZMtxjBxksoKGwPhhowfBfaxjPEEH5GOLwMUQoWGC9wpNNnV8gIXMSbxzoJZLi1Ghj5qwlwW0pSHqC+6Fs9JWXaPvSBpoXJy2cxQ1qAvhD/+MRhHQ6c4LDzZ0jCVKAGCxOMupLzsG4iOV5ogtUnhKBF9wcJMZsp1Al3hJTNp0PUfGMFdVyPL41YP0yZwXeFoCPWWDr4TDkkxUf6nfAHYoLDi8SM/OwJDjly55ZCeqBqsOuHa5oLJTybPLuoKqhEMGBqBc8zalkuDo/yRbyDossN1grS6t2F8TLQvY8RoLh7itmLYy4Ex1tWK+OeYybRfZ7t3EIf9KFRZLCYWF7FJF0ULxIc9pPIk6YUw8XGYwjhqEK8Ns1hOHXgD04bg5QHkinY8aNIf5Lm3fUbfjigXsplkD3GwcjGG2Jb/ZspkPNSk1FFNZTuO9h8ya/7aYz25x/JqJu/sdk+5eEyngqaNZLKxjp/CQdtM+KcdiF1Hu3VcykwgIKNUrSgEFqaMoDxh9L0eriZT4QPhjrTCDhV5qViLNNkCRymItBykD9urijEEe8FEDYtyfSDTUWUSplFRvKgsQWOf45pVMQO8fwVdseLIyBgG8tQZ/8Qtgm7Z5WgpZSnTBXFTkLWZoFWWIoXNm9FJM/cn43VPLNgkgglXTJPC3BISIOMxlEsxdTk1O28Jkvd8SO4629WCUDBjivCMcYcsnxUXQuEeU/WIIaFD4SzWSxvEXCDtDOfjnIyZ2MoL1oeYrNkYuMy1rCq2HlF38OdkNHmkcGGSXAKTd1gQCKqEDicziTlnYnYmarGa5NDkv9BW1r5gexUOM6N7VN6cFfJCEkoKFfTFntkDWSlEcDKOkyTtHuVqbclYTsF6xL3gUGZE6bwJb6GWVXxLBABN3+hYema04hA2bt4xtNg/SIywUEGmFnnl0R4Kbs48YO2ob3konmBLKHKRIksrJ2j7wJtNzmdU7gRTzxIher3dOjiZhBnGDVtXG76aHO5mTrHzffWZu/GHKRM/LF8ZMxtS7nHHFGyMAnseePeKfdf2H598k1MJ4sTwqZiUCR5d04q6YKhDYDHqn42IZmLsxIfIqwoxLIxtdimj1BTiokYpNpbIkBEY68NGxsdTOadMXKugMDJ5u+xGKQXV0/hvWMzR+HxaqrJdYr0PBs+tstVgsrGHGL/oeYUoiGir4BEosPGKBVVEjYpA4sBbl4dLUblfBfWyYIRVJJatfhx6ctE1j2O9YBBtzFCFXTSoDJUdZiSjO0uphoMUFm2EQvgMykNnTWjKGZMo48StctJyGfNgxBQLsolXnKYDkZDDwMSp0AJhHHyECfFfpIBnsSW82pxbwQ4pcdFMgkn1xSeM4+D4ZLp4X4vMJYjk2CKI0PjQWAygo/IV3UYEbIG5FSLnjUuX4b6VW1bwDxUiNwW9oeDzLXgAKpNuaMFN91ebJb3abjvaL2xOJiObUEQImAY4vQcytuLazE2ORSJjkGznGw3bpEyRE1dooKrYDzF3CpfTFKXCJcbQqygMFTdVKQpA28QLpDPsu3cjqtj6X3YUxawomeS2hch/5HpHI2pc3IKztsK8OqZdYyNrEh+0wzcNSo4eQlMSPUQj8A8Z69Xe8lQx4pEOEQLLT6gqBc1UHKdkHFdErAp7kTtqFS7hhmFjLLDB5LAaTR3LomScABVvtrFuJgQTQZUqRKTX6TauuREwwkSWCmyR/yEibZtHPBSPIDq0EQVbCJNbDpLAj7m+yxPFP5FLCfukSOhwzrY2WCXEabPkx0fAP+NwMbMXs4RzRsMrqILajSLxAxOQPVaIqjfdAmR/JpRegnyS0BKsV26hLhHCzSjEbipamDIfqsgNS9t4h6x72EbmLWgB+NuMPGAgcIyokAJ0k1CsA3wfk9J0Uq6lWHSVnxKVnpPG3dqQlpUrnYt+h5DIKBTifKxI+oqx1IpERsdtXCp5DKUdiBOkuFxtmdBBxxrOylVhMZVUjIyBloe8rKwNlUacuWMlZfh2IcrcsCcLnpoG6xdryl22FlxJXhuYBRQOXUml4X1DtMF1ldshQk0DcmxILSMz0VXBFC/wNhP4/W6UGTGkl/E8eSDYxgG51qk8FmhMF1ZkQ1wwYRqZggH7zihnb/dmwoOTJYnNqmP+8GtmCHtMuICT/qvhFmbCRVoGvtmMW0tcNSGVMmEGuwOYfDCoClMk8iwDu6D5G93hqEDZK5hoZj8QcpINztfwMFZtI8kc/LMG/RhLgGBJJoqZ8TtkItcZK8p0kLkUpcRGZI2Q1oJDrmDpdKyyQigy4/y2iY8VJcuoOAnPu9EFkiVzWxsxcdsc9heKlmKIR5UlYLGXLL6eDyoqGGUZF2op7AGyLXGNTZCyDrYdT1rhQidioHnqiiG4sKUKVkxGVcjEuwsOsSSjLMNIiJDVzI/x/IkDZnG7QEAJ51ZS3B2m0fBSio8X7m3uyy8ajqVOhePYbFROUxXCkZkh5YJDaWgixu8JC3OTUBYTmoi9IC0+mskIMvmOvg+RFsi66zY06XqE1OEVa4+7ZHFF/4XCQ8fjN8UwECpMgRQbqaoVoZ8V58AbZOfR2B3YYpMUxRJX7g36m0L2aPk5SKuByHGAFyWkkWVgzHX+x+y7v1KzrhbjD2aDv/5gm8uJDiWdRUUq4AWodySyJDE+/jbgnBVDAH+beINyGBCcWS4d5aFgXmAXJWnkEG6F2cIWCgq1USV8jIhu4RpLMOG3yss0IQZLmo2SBhKWQCEHTyJArtJEdCDjJCncgYrt0Ajkpi72DL0nJbrhVyXjoGJtZDyphRvcSODS6zt+nIwPJ0E/xma4j0l3Ja9rXHCPFkV3ERUZzTGFhmWGT2MmdHUiAjg09JakVLMiek9Si+ohfht8VFcWL1HGGZuWaQfrIdrSuI85ShZiiSIREpk7SSGhoYS92JeWnQkilSITtUjTSMehKHdSgrPjzSCQX4JSDEgM4oZJX0koAAkhVMgtMkaEzohDCKVONtogLSzLCNfUsE2KMiax2wp7ZeYjYwmITPgZbmd7O+chM0lXTwai0mCSkr1wC0oOvZXdqihye8epM2GPXFYawjzCdFGigORB3WI4b4EimvJHE7Ef+RukeeNciuJCCQ9ZIWafpW+Q6pOi/ErwIz6i+F5CP0ikTkjWJlI6bVrzYdaFHsysq/X1BxMuSWkVxOVMsC43HnbYPFTtRtJbWn7RFRNlKW058VFjYNKiJbs2REAk22XaKGsW/UEb0kX1+B5wyhuNEIAab+sdf6kIKsvpbJODV7ZDTpt6fdAhSxT/rBjBRUIdY7klyR42nYBVxo8vMyOTQCIjpyjyKbUDeV4IfsTlGMC0LkiWigQvpHLIJpW2W3H8d+hjcESFfI20cvB0I5WSNpUlKsGFxoUeuOITcrFIZeMCYB9XJH3hu4V8qtzlEoraRRJbJLerZJsyiNGfIGLyJZscDWFCOGj80GAjqlPRlNOQoOZpkMI+47KoFVIs0qgHtMr7qoLlQZotl7vLXTGkL+I85PSwkip8p0J9mrhcMUnhDDlw9Xr8YFKcEnlI4lTGEuLPxIZJOtamvIIkdbmuRLYiMz1jkxKNWb4hkkjMQhK7ass9UPQglYO7ypQzpRHZiEZFwlpq8u9UyQA+iYlaxByhJNI+7XilneLo4n+09yhTFXqU6Z4UjOji/nxXxmS9hwzsApki9TIdxCw7lMSmaAv5lIrA2Nk3oia5KJ+bLKOhLDVyy2KSLvbmP4QCC/ZDVgQzwIqKNAMyHTO/TqjMhaBXgm+lhDZPtpIRIvouWgUqmDwfhSSjRlytkjRumhXpDajvQZIHDpuUCKZvcLWxRSrp6FmxLRQZO0Csd6iWuGUnrF5YTSaU2iXT2PWCGSJbPGU5ARnGYaWxbh5rRYzCAKqMLY43y3GRFZyqU9wV7o+CX9B9qiRlOq5fI+RBYqbNkoRjXRz5+OUo7IqSYcPg3GjyoylPS+Sti04krspvH+Ph4qvEYA43EWYxt6zIJo8QVxY/kHNI9xJblvSIRtZCXdFaFicvm+bc5G+rEoME7qEEpZTpdyjpJa7MmIl+qS3CxIS1SFvA1CtKewm6LgVdvBPtTGJB+KLxQpHFW5Q1TnAiVQVEizxJFAQgGmRXo0AmpWDU5UyAYFAy5L7kJldSxpRMuzQI8XBsD6WsN6XHIITEGYwi5E5RykpfduZyJsCHl6Qk3q1csSI1HDMRg+Fh242Ibde76W7KaDdRtpL2iQnVwyLvGHyJOKPubBe1LFVeChJmGYdYsvxGixXVwwhEBmYYcyEJoJP6HRWIwWGTRKboQVU500qIMKtIMkrnhE4u3wQnQWRIPkIlj5v8YTfFaAIOhXnYYFkp0FnSKqi4AXImGIdzvmLyKAGyrmRP+YDkgpBhJzm4vHb9uBSYX1XClbuf8fPpdmemVjjyHMV2a16HJSE0MForRnAVHSmZQPkf7Dj/PhLWCzGrrKR0fIZZ8SytRveUtMrlIVb5hlw6Om7FhuMSctxQBKsKNCTaSU6tVYmp3Lyi+8FCKkozEYXSFIrWhZB93cSm8GTK/y7GsTTdsORCIcU7I52LWCG2tNRnyfJEJk1egYN1JTHfly8FK53FjHjkXJW4YjVjCSX9k0RUOXbk6VciFkxNCUOywQkNkSWf5SlNy+/Japajox66jJKkK+Qr17LccF33GYpRnljQ12HiGJxJ75OGjOKaiEMqjpvkaZiyFEf4Pzbv/tc//vsf/9tfefiODMGXkXNkiV1JQsRRWpD7Cl9MxBggFXooQX4madzYM1MOzaMoJCvfPyyVAttA6WdSYsnP7RJQ5GZw+koDTzDyzOtjUNWG4uGKpaNhSItB78lD+b5GZ1PqsbJixor3Z9Ij5LcoRL/kKE14fSOCXoUWygyMSk5QZrEiGUtdlV8N9XwFd6Xmh75YdlKMBEU4Kl0MFU4pSIlIgXEpAudVwiAsMRjxtK76HNioeI7SnwtJdAWfXFRmFFZAFmdEXVDFSVJdUpRFh1NDZSzKpUESKePHVCClCMGglhtExWJjZeTqcseuSDvZfyoCqyppglkqBK9qpqwcdq4+tvFg02UTKQoq5Vp1OUqKxPkBf0rLWG9ZMgHfEsw3TnFR5UarrA3xS76Bol9pmX/9yKWMh8usrbqzHPUA+xvbfaD7rPoY/W3lGlT5u5W90rApVVPXloKmBIekGGRTFBR9jWDdMn7QeVNQJVh4H15bJjUhSWaK00Epeat+DrEm9S3K50YMoQUFbbNiZelu5BmDy0hZ01EpiOpHaR28PhFWqkrwgZuZftVRgomgSQ1X+mtYeR6FHLOCq1/GcVEJFBII9V6p5RVPf+eemIiCvylTFrdCTcrZQNqgD6/6RnlecH3rf3BcqgptKN1O4Wk5CuCFOkDl86mKQUUfhIq64vTQl+LZVeFykwcypJQVrs9LLeWGU5WXcBlmPq4cFKW3kx6GF2bIoYPGLvuEM0D3pWAuoqVFvDGFdItOjoqsxUrRJFJMxWTIV/Lg66JX+WBVRIWhQfQ8IzGa8kC5j0tcKxDSxgpIErivKgxQoUY6nAS1Ko8rHzF6zNqYVTUmh0ddxZhteX9LknKIytNVOtFWZj7pl5lIdMMlUqaCNJXlrCKwptRFjJV+JBMoylioycCgI0QFJ0XAJsomlkoixTe1IwulKNI/UACIiqFHSzuyEySrSJk2q4RrrCq+Si1JJpiV5FaWfoz1O1RKCRdSJpCCFsrtSnodFjBeVT61qq/wO/S2YqEFt1FVUke+656RpMb+IrJJRFseJWJSRvZcaHkfMDZWsqZC+vxEHLoo+48cOOzDgsJbdfeaQoJKgheBBgmBbqsISjMMUrPQCNG6KG0li5oMIF0KpR1nEbPiX3K2xbDOnBSHlTUqk+CtBkImVTQkTzUVjmQa4RGjgigpXK38CrwiMxz1JVwl6K1IzUO1TnD9TPRI2XccA64bwrgKQEj1Kqg3Ca6rGlWKKCi2iUsFJwS3IsXzyPawXSrK9o2yqSM6IDkYhUBGhjKLrv3Kz+zrZ7KLFCTMyj0hnSSr4mdlbBaljkqpWvGwkJenV4Zd7Np1UsKUCKxiDyoZFEoshK6LqmiJ62OcDGUPSr3H9TZlruvrZLvidiemrwpsPAtVkS1U1aX6qjC66+qqvG3mdY9wxypBpxAAUHg44onRB/RfirsFRKq8xaiFpazsz7qKJlcl91sNlp6qYscldYrKekitTCuZbxw13bq1ZJXKY6x8GVVFNSWdKd2hQaClyxLJ426W2fv6y1QVnBpRUWO9N6nUDrsL1bzklaAqvw1HR7ArUlKoLHz5kKsC0DOti5PrKskl27a8S7iVEZ2VyNQPTXpF5bgDvA0WEEnDrLqkVFVKdhfCMJj8KmYizqlQ79rjJHudylQSJbkZfBVFaaikDzGATMvUI8gJHJMKH/JRm7cK3pdCJguyjSXdVYUYuWhZKpKKOEiwShJPXenLfWV7dtEZYv0wberyvB0/5fbYmomSqfhzKBaGCKMJQZFdLbbX8CPZBJRFTZlzJg1DRQwrFIlOFpWUuQr/5CxApMrhJ5drU/okGZliLWMldK7T7bLrYJvYayVKwaDgkRpJDlRVo0U6pHRNfAl4feBoyhVWZRfqSFNBYNYlUjqV9BSlzfdVt6vMO/k4ZZoros8/FWuISTKeTUxJeR1EUaOMrbry0CIxODsx6AzphxWelHyOTDH1f650MyK9ZPBBBqp+M30VQx4vvbReqgAbgVMc3MxTiQ745PNytUs9q+0/ZnX9lRpbLRkH6M04gFmkqsXMq25bHQdULY4b3E5qHl7ZIrkr9VAF7aInZUkT9Wjo0oUiv4LBFpFg4iWmwsyVc5Fxy0iZWUyVdJ5VLY5uGYcqRQnM4g5I6FMyzbP8RsRd8FgnVWwExdswwGWKyzfXVylUWnWnoknVnpAHUOayt9ohyFFhlbIbpxLq+Lwyv1teMR15x1WHrIYaWeEcSpJXRbiS+LvqRFVHzdRVIiKbhuBD0sc0Fv+rIufy2UuBokgyLnfqCoegTMrpkFUvjONERZsqwFKhliqfw4rKKQyHDcIVwuGc1AdBOfmIn+UoSfIjq1xMVQIspqtKLR9R/KTimaH8Rtmd8x1ZWitXDi36yBTnwhYlOJCo3rErF45qYnWfYEsT6kWhgEYe5UjexJT+j8NMBXckwTTqUeqSCegP3M2pz67sbWV4VZRL2JtK4BVDUdAvEyFLSJ8VshzKh2tv5VuZ0ipW67JF81GiXJqSJpVHgLsZFpTFaaKKkGNYni8tsMb2DtvahB/mlhkRL1M5CEgPXEYDc6mviu+iei8sQLzzynhUKrfqmguqjKoIyL/L2PC1yYuNl5jbAs9SfCDhEzK23I4kCekcfKJi26vIPqhGOKhag8SaJX+VDZvQvyJJCfKoo6BADIl7q0oGFauTVKdKtiY/pXJh0LnIqqp5meXS18kR1hWKqDPKTVC2lpzR0HNq8kMPzPiisq+qA0QBUQqN5PCyjIwKSLIecRUM5FLDitdVPP2yNJrS2bEnFQdDxqV3fFwpLdA8VINzlriKPr9ShJqcmaKEuMzMImUde1CZn3KKq0NKUw6u8gFIkUEQEg9r2EArsEDGdaaCMOELxb+ig8RSVFYwGlujoK2u+kMq2lQtoXJlxpKWoAIgIgmJnekSd9CIGgrA14glyJlJGAHKQonHSYuKajatImsrCw6C5wYpPVwFSGRnG+mit6sInrANOnij7Uspip4oiq42IPFdJIoFgjUs58Ao4soK6KOhZ6WrqRRplXoreIXal8WX7f3paW/FaqIzJXz9lKanusyztjLhKqlPo49V0qCE9ayWC0kJk3HpdQhvFUUFbWo5xMlQYVdSLyYFoRRYpUNPletC+gEpQNi2XdWji0APF7hqlXXD9AMsM9XUt3c2eZICnuY6CMSVBAgVpF3+XMVdMDPUywfdDSWL3DRiblWpP3DiuFIyDlVXWU40qSh5GSGShEf21ErOW50fpBNxyWU0IQTseVnpvgl6hu2RE0cJ7ZBEkXnH4cDAMy4D6hE5dSxWOeXFOqj8Koojx6NQNM4VislSoMz8YwNQ6bJ8V3V1+EBwqlItypvFDSjqelEUbqQS5aiBXJ1lUl0xrzSk9yvfkhJIWFRZ7WKawuYqBJVGKDGs9EmIv2nyEpBZJmBZlUfKTKBEjPTZVbCkSsy5nFr0kKorm3cgsooqFzT7oFQbmDn+jaosGzonVHIY5XeITfHPZZuyInUrQgZMxRTUowpGa7Oc7w4CK++Zm1KU9kF/pIeNZfzrZd8h80JlqUXxg6kMREqHdLmUpomzFJs+EwElZLCk7+GtqUXWcKnLAaP0l0QRIPnaU0oPGvKicgpBVItC3q98aUpUlYsK88P4kZLpiUEpR4aZYGeRgIz1ENNSsdIq9UDFUYGL+nRV3b4oYZJhe7pyykFV3qSqIRNXRcVmiWCcHACrhEY8h4gMt17xF/LrVOUkOld7iCT/uLzJKh+rkuUdqdJXooVtflkpA6uoU/23yCimhRSOeRXnJKVPYKgoM15+hapMyLwasSXFH5uUXHgzhuoi5rbaXqigJsv9vfqOqVlYWK0CsLqHzOIifxhyvSvHmYwCtcfioiI8KQEdh0KiRlqyXBMF8UoDV+ZfU711onxESnVCr7GLxoZ3FViqbE9BgaIs0aTCuID1qw4xqmzl0kt9QIMZyr8OykgLyqrhFta83BN5dZkjXRHKKJiLBeWi6JzUu4gsAdz+a21KOQkiv3SYp+o519WLRKLiMNVk3IvyuAH/ZwbW//1XGdP683/5/1424z+9wtvU+sMf7FTJ9UD/JNc18P/9/c8fBn7q+ROWpbr+Zha8HdT1bzCsfP2TCtXz/WdGOref4eRt17+pacf1Tyovuv6Ja3GbBuK6hNsH0GVvQykxvf1JofL1p3r8qWAjtevfZDfd/gRHuP2pPF6GXvl4f3vMoj/miksz3Y6gOPNPj61Vc4rbn5Sbef/m82V93v+EInffxfL8VXv8CZl5355RHn9SY8T7z8bjZ/m2/XZv7bJeqdl252V34sUk7P8Jd4I3RfAPRhZhqlZs3EieyjVqbG9UmpUIcvtrGquR3pV6Va7Xn8RK+Ow6XhGtO7nSD+H2N9Kyb19RbcdtbFLZye1vCind3oda1u9/a5+/1c9c5mdsPf/u/jeqy28nlRTtud0enH/tNjjV50IQielxBgoo3P+GU/C+W7hg7jwrPehekuD+NzT8ev+dMzZ536gfdvE9kfwh6+/72ud99fzd+99Uvnr7G7f89jv5J/NvXgr6Bna7EPW3boXkgJGafJWqxbvci7qqSO87oYB+nffrghgPtwNUyXK40yfJNfe/1fb8mzI073elP3+nlpr3343n/UFvf/DQ8PzdHA96z+pPU2/HUJ4XA/XjcVnkp7yNVU7O/a5g2z3J87EJ3bkC6HoPMu6P6yM9vTpj7+QOd759Iw3nd+jW9/fJ+/kL71PXidteyatw36vs/C4+rwrX9rdlxd+q5djc3QsKO9760VQvRNxFNEEKH1aDk18BmqPCizoy7CEtMq5AYlxVB+38UDl76iZ4DL08jVmWaXgPvb5XFqO6ODojVRogy+T5UfXgVKcVb7q4ibMaSjsjV/5meI+sl4dTnWTm7puKHvuzDcqY2K1TzL27s1U9Yv0s8zIffIrq0rvG5fMz1aCX4I5Tt5se3e81ZaMmd4lKOVUzWY3r52ddLWH8eZI9oS44zjjML4rivO+p0qr7RLfW/lnfdS7Kgaru94aSVbI7z6iudCP7C1xJhP7AqNzQDY1j7ytu4lGNGo1En1JXrk1yP7msvunTKYVAakD2LgO6DFTzHGfgiW18OYKdwSurebuxD/v5Sz9/1fJgH9I2zbpYOTPhxkHSijPO5q5UkQ11B/U2KSkbT6l7zv4qZXv4Vwuv/pGU9hinPNLiU56q5dv0bwi2V88+t1PENrmnok7vOy6pGk1/feob0vz1Ja5OOn3xuvqgpiQ+7yB8892ZfF2FYv/+OFUT+DtD7hwhCn+FhBd8HlBVjelfrbEqOvxxSbX47vdIpFayqTfPqE7DLu+oKwTkfk8nsWEBK5k5+fNU4CH6+xmUuemffBvn+399tmqb/PWtViv+91Rv48s35cT35LKNonqaX2MbxgmMvF62rF9hG0sdbyQU9NWR56p54IZS1y1npZktSKfbf2WuUxgPwZfJTRX8yecbRGWbfx/JRVTDYo9vVGVkbSQWVO7ffxVWd5+br0o0n99oDbVvqIdQX3HXR3rJohBnnir43NxGemt/NYf8vI2b27Ea+PhSTsHOvuGnFCP4klz8O4YtlS/O4N1GKuz8/VzxyI00xv/ffa4RtZkxhz3fqP79J8+XIl9X5ZCnevoqR1aaY9jINmJpG2lKgFmpAs4a1UD8qxpfz1D5TcOl0dVdxuccVe1BfpFz2P9rc38ZHf0W65jta7A0iuaKuMb8cg0yiyA6AZ6oC6NaTca+9Am1Cjpdt8tTvHZyoa+x16fqnU1Dg8+2X55GJeul99j7U3UO6f53I6p+WbghzlhZLWf16Tor4odidN5YQlo15s16SZxcF95bL8ZHbd1f71BFZfC3uSmxuPpfVTWQSoG9oWCg7E8oUqtfwuaEaBF54TWXh1P1ff4+0bQmn63Gy2pmPASuM1Kx1Fj86a7aqs3ZJHIkVdfrb7C65IXNSonChRN3vG4SIdEdOQ3lC25OVXbH9qNdPds2tFTVWin5QwkD57EhQ+VZKdPQJWHakkVCt/6xBhUue589MZkv2zAaednOfXmMfk9b9geTkVkzk/otlTufOeoI4o7RCD6ixt2ND6oN2OxWJP+75bbhNCTWCdrA3S7ivq1t7h6xSXVt3dwC1aj6G009wVJXvVsQ03G5vFsAq+jdXyvtyMoc/lKX4bTZYsLf5azPXmY7VYnuj1Srm7ZhMVJmWtzMltzwumHF6nAZN9dO5VMt7Uaqi/PuRENRCNufbum/MXSlrPcNi1Gt9tww06q+kdNnMU3/HpuvCqFNvXbdr/7WBqu1UdscKhkR+Uu893MjIyptRioFtfrzJWs87/iLyD7GX+MvmD+lv4xkf4m/SIvppNrRpPnKXwRup17FLgkryb7XsGMvUy3adoK9L2imjSLT0m8oFNQ/tL5jL+Sgtr4ZO9SAPfj7rM6NacOYcC/kvNWeUM2VU+fSBZmzX7fFbTlKVD2xtfu9DHs9hsIhFZi5LCb3wyRyWYyqqnaiXWBz/i4pAbBslJh1dzYjVYaxG6me67NuLk9Rb6DdRyk9y3Fz1dXPbyPlaP5eWtgxGHXz3Egb8a2NCiMm0TdMoisXMvrrHGqmtxlJPpQwfdwDVVrf2O1QOqx/T32vKmGu5RcZjLEMW/3LaOA3OYz99mQnEaRe+kv/2knC4VLj+tkPSzEXORySJIfKO9P7abk9JUlObmZvLHVgqjxYT+vtqaot82YsaW6Lv7hjad8lbcEZq5TCljdDiYULRskfmo44hTNUDSlL2ows6m2ym+9qhLp5L93RethscVRXqc0mrmYjK6zkDV5cuvmDhxBJsz+USsSa2249lEeO8Rs0M/Lu3EHqEYqXu40kDqa62+N+3uPbV4X2JshL97HyQ9uGzKca5pQdHU913vCfJvWhFzaR/91MM6rNrOaqlNzQhWokNsQ4lJi8uR9Trc93I9W80n14dsd8OQfUC+iOcZp++GMY8bIRT04jY6lTIyOoyguvyYKgHGNzhdRfItcNPVLAMDaEQSRYScP+TlHeshtJjk8t/kikbK2b2Va1Sd5wmaqGAxuKkcO/bWZL6nre0ThNmvN3QteRy8e4uXXqm1N3bFzqWgy795bDm+IMlZtx91H5Wefmo0U9ePJuuvPwEzi7oGKDsdu/62xvFKZ2i7vXquN82/E0VbTumIAaS+4o5avguEeaDr3JnZKaMP8GAZaxX8xyOHt7RCV1Kb9BgNuHZPSkzdYjzA9cwV9gLNhI0/5zpl/jK0uFIV9WF/rCWASeVnf0MgWvtaN91cEKEdnfRxa82UdGbUUKDqmWNjxYKJX5S8Ptscsn6n8SuMArtjQ8dse+4Pk238yXe3NjhG1VOPsPKfzum+2lsq3seN1CLxibkTRt6DvOrC4ncTeynBWMu7KVV8sT/5bPyxbdpjsEjbjb+XrE77yHunA7dYnc2L4jwKhWIWFDKeo3vtOD5f7dnTeO97plSoTcd8JWTZ1K32r16YCk2tFu2igtcrjtrAWcGBsK9HgL5lErLzuQHXP5f/7xX/7lj3++JL6tJvz36LMOVbVJy25DUcwqh1X0Yx55VGPh0p+ezY/3fT6eKVrYpYQ9BwoLs56TkC5fxEXYj4HtMlAYES27MxUUs5z24zBNv88EbK/CrGNkvKyDro3t/cVync1Uwfk3Gnx6plrVuK7wOLpBf582VQC+XYMEVk/P1JSvvseVyzO1Nq/urqq9oNSYsTBCz89w/4SPK/L6TCG79h43HvP8eCdu81QOqD9udUjp/ukT/Vxm8/P0qSVLX0f4nTJWrdMxsF9nSobr+4tXymhq9pHdk6hq+9JdaqNLSvqOu61CfR3fMy1XcqvqDfYemK+TuazwMk7FyuV9oa7bHaPa+J/dcKeB5CTn4H5QAKv1m4B6Iu/FPB7MwKb/Mmo5+VYYYAqLwztk8TRue5/3rFlKfU9h1ytlpXf2yXNvyVHsaUMERQXRPu9QQ8w03cOUL+3zwSuByHj4hugvE2UBaVaXdUiV/EYRL4xDhduSP0/GMQU+P13GUVR7HHxiVYPz5l5HCq7VDsphG7RKK990l+vaSYVJ0WUbguL6uhiv36PoaAz3+kuCVn+ejaBtKe44dWyOPntbFlNzz72oR0z22aKcT8FlGkLx+hDajSaU8DX9c5BGU106WyWm3edu4W16PHmGgI1mdK8w88/fwOLYz/NGE3EetPRkGdJGWvZZRlt4xOUXeQbWTOgvW9qv8QwpHEOYtPmuciy4IP8uttVj3t/bMs8pXVemgTt8eZ8dbtNXLbjLNIjoRl/fEOTNnBum8c4ufTINNcL6evzjVRYfWKoO06jqiewzDUHoDZ9pdGli2b2MyhP7XuJyvXDqWelfxgU05zINda8aPtMQBlBPPtNQT9C6YW7Mpfo6Ss+H98HTieKZKV7XIDC/6Y5T98mYfKahMPWGaZBzmH2dryzoM59pUOpcfE26qu3rdJnGUHei4l5iYRyN4Csa/DRmn2nMftYx63XP0p5J1Xk8+yWWQaYbekb+CzzjkutGOLiKYYxTrhuXtPdL8h33q0Xp6Ors9Tad+uVhWoDh71zIFWv4DgUT7OLROT+Mb6pra7Xnh2qBufJSna+qpeytVOTzUNSczv6Ey3uFRvhZ6rhOqbxzpfoivstHhQsyL9mwn4eCMfs4xUu/f7SeEz+v841kdpVRN7vEw1tu62kf3gm63XuodhH+Sqdad3xO5npsFCquHBNnukOxgexvr/r/fmt/rttAVeTK++oOqTCyVf+baCD564m4kooagrTof3OoWXj2yYg8v5XH6n2TjkFfR/qdUNKRpd2ehNKE5Bo3BJgFxPW+MGXc9m8e9rBzoCtVcrO5ahNycS/fiCjfyiqOhxfOckpvo2in1bf3o7004mUjHM5yWDCkSgkL78JcumARg89b6JSx5S0T1jHmp8ziRjHi+Gn61wZfz9L3HOZSs3AI/a9iP6/ogMdbUL3j7miTenoO/8bRbeVL/TeSQZLkb7nV/VKNo7jF4S2qfKlhM90YjqRqZ4sWUl71OQuOwbojJ0V0vkd6XadKf2LdcJYxVOzszrashlX+5sog6sEn/prfWXoOZ6nz7bnxvqlcu+5zlrWUvPkmtzEmn4hAsflecoc2V5GTw1lUb/atSZi31+ZjKe4OqYuRz1jqNbh3O88RHtVMX0oY6Rz5a7eNTweT/CXGory2bBpL+0XGsip7ClY0zYtuagttdsd3l6+sRT3Ld5ccy0MFgx5jWX6Hvrk1cx5J3A5jaeo0UTZKC92c8tzQBFKhbZQWVaLVtuErJKt/2eCNYMSRis9XFCH5xLVKf2gPaykuBQvBa8N623hURZ4m1M93/EZNaqm0458LSNHnK3TTXlamO9t2mBvO3qpuMmxoX9+sG41lpbNt+ApmaI0bjUUBpjh333wrJS4NUXYSN9w+q8Ozz1cURK4bjWUBb570wdseCdpmw1noT9Va9k9UzcHLjmsLpCbtZEw87+5f5Cwq+xkv27m/wFouKW1VPR7vKW2gzw2tdxz4MlXQAW0ejVRoQNwX7GqSd+z8mFLjFcFao6+Pc1G0rrxHC0H1NJpmmmpJtvl4V5tdOT/W+HT7uvwf5TP8+vpEwTc5K5u5q/nl8rpM5+V9ISDtvk1G3sp+W98et6mptfl3dL0/xsn+mTl4kZfH9Cpdjpaje/v1222hHby/PW+PtdLv6Hx9HGmgulyA8/ly8AWWMrQGh+uegh2yyivHAah1JRciOWtPndGqBhsp7yZOQ5bzpt1GY6XMNbUjBHd5TJZXVNO7Y/htUzGqVh7eGn47ErpAr9D8opbbgcKOz7Q2b7SG+Fj6sHvgRY335u7jFA30sZ26MOpa2RyZ+sPXE6nerhmZOK1+Rvfbtgo9MqXtaGUZB/fbV1fNKQvOyP9ln3wx6MU7Xxr0skEef5JRVQRtW8KdQ4mBpHnSW01FIt++rQTkqSbAH955fki71iN9XmJ/Xp+CSznPtv/lxZ2u9qeMgMtDWiR/q3fH9aGY4knXOD+ki6zSiN963GVGlM0djR0O2XR+DFZdL9GfLx032le7D7eNAH20j82EKSY/G0DXhzQYfn8UNnj+KL1JR/NHqqYupp79xdJuuH2U7Xad8GpkHP2RgsL8nGrLz5Ff1fNGLWkeFqQzX3os1+83rxOiP2VtJ4XjOqF+lDg5RPit8/JGYh99XHTlfi71RL23TYBJtHRqdHGnlHpOxbqcC02zFu6Ot1Lh38WTN/LyYlyqc7NSck7X1vcnqZD9eDrRG6nQ0ml8M8DOS3WZjHEM2wBTg+ZXBdIQ+3NxWcxyCSsniVbnt6Q4mlkfF2+8HdIXDqw2t2+xOG66BLxipVhpcLkL5JBW09hjcHXe3dLn09d3wzDqR7CMm1yiIVsPn7HlJhnUZXYVxY+3D/78XBJtNbEY70qL89tLPwoL3ImDntTz+Ay+Chbi8i2kzcTFt5dy5iw64SDq6bPfN+1LsZI+NoNN3hmfHGW36GSj5/yc1l3NIIslHqkxznD0lyN4Ng/uc3pK/+PFYNbY+Fj0Kk/z5j2Am4rtM/a2nZROtS+B3vUTIWuFDYFG2p6tqIc3Gv5VPrqP2NCZCugVWb+zvq64C8oyfz5c7lrXWBhlx+ArCdFNfEUbvSUDfFBOxHkl7qUfps2Ku1LOP/R1JyA6gcy5GQt2xyq2fy7Y50Z4kWeVw2epPOJHF5XnH/7nv/7zPYuuqd3/vfdTLitYNBTKI1FYPYuazF4ao30epdMjQfvQccIZJjADdG9nGM0ICfAdz8p5GP4Cu0feRJIAEd+P4vmRYHaa90I13VahjfNKoUKk4M9SLaQjbfWeD9FtT3O57pcAC9xH2hN3K1GjaNF5PBqXF9bzTl4eET3+fCufX6gm2+HzqF9GrVjt8aieHx1hVedRPWJzx6PzHr+b3xyP2uVbQub2XjiO9FZvhmo42r1RsasRd3kfSz5vMDVn9NtzJjKE9NK96Qv75HMsl1FLhE5/IuTXfXf4siGCGt3ssBBxvNkD2UD+nLeNhKzDfI5avOF50Y0KX7amlw0AgqW+NODVPL6w4kv4a4GfunKGuTAKT71o0ko4feeQpHDqb/N9pvbL58zT07MoTL0Wzz3DTiOrgJPcLxahsUT/i6Gd8ySvM5353Evt8iwLSiu57xTOUeyh+rMhealGdxVV0AD+bKL6acZzrell5+LPqQtfvcx1CCjOnSvr+/aobOHyzjKOrkGHJL48I4N2+OOE4J79Z+x36b/yznTZmQW/uHknuCKfDJsL1ciF3/15wuxG3MxzQWi/5znPz5q88tN9VuBcnz27roGAzTfjhdSt69rzpw3EdRyILf3b5mFcKSace4VenwkWLrnzBA9nbJ6VeO5bet5Pl28YIzDqM34xj4yXFl4aYUaPyziWk5e2z2Qm3DLzwT7Ag7R4Vj3zR4HXZqrIjodnXqc0svAZd+aQZKuDpHY8OouMMhbDcb6m0PBHgF6+RV8BbGFnlHwFxX0hWaBf8XR5YeSYSHT3htF//iOdLrNvSnPzP6Z7lrxHMRQgCT/D6n2rRvLmSMkEyILrkW7L51EV+NJ71FnXEJLSLN6oKDWf7g3OQ6wE4MqcV8rFncrne+2swEA60K83SxhveytL7UIhaq9e/Ym000QujxL9WGt5v1GX6KQHzvMC5uVs6kn/ukxfj75fO2urAlz7EN11lHJlu7dZdGjDbPYe0aFquDOkiVCN/uQBS+rOLvq8ATiDno0pvJUKMYenUnFOhzMe2g9jo30zVnBrgR4m40EIA+HIvFT9sf7cP83euSefP6tl/4KPUK/+958/qA+Dpg6fP/d3yq7AQz9/Th+QDszu+vlm/GBHEFD8/Hy+J04taHu8vASh1YfninCAp/GYpLCDP7Pp+bOky+vzB5ujnOf+XWk9/3p8Vkqe5ufdH8wPvIWfGY5wggL5HkV/vySSzvDd9PHZF+XuPN7SVm/595/7p/W+4Lc/fx+fmafzy+fHH4bg75+5z/gRJLij6mOA4IQ/GzM/x9H6aTafP+M/Of26fJaUzr/+bno4//lzosJQ/Px5fEBc0onqvhMnqRvN8vby2JTc+vn7mxyZ7OnP5dQq/nm5bD0vMHQGaAq2KZ+G8befroJ/CKSndLuJKjn6FlYVsIqBTVKloJqirZZKhyPu9BTpN6f7SLg02R+mXIlc/VeCxx6/CemnR6hN369dpkkz8LmZI+krw31hEWLccIeppORbdnAZh9eh5eo+Qy+J9ZR5fH5mCsM3CfqygKzeX3H67xSs1Dep/LLwutsuaZ+j+MPM/Py+sV8eAY8VN/MA9/WbNH55oUnv9s3TvhBJ+vnUCd0eXRZ2eaGJ4vIz83DHKWXhW/B2WxqIoJuZCEL5WyVxfrYQz/1niam8H8XrCubPuQjqspHlRK79/ih+L8d1/u20yff5l+/RnKfocgfBS5aXOrQO/IKmztuAlw1wOcTyC4IA8Q6FfllEIY7wFhyQ7pdztPz58xmOpKXHnwFob+X5a7ICnD+D7/199xflA6DF50wSscLHS1CiTu/+wvn0ddiPbxKjCc/fE5Ftz7m0y4I+UoPYxXxMkat62pXPu+l78F3n+Px6uL9OOvHHz7MAXT9/7ifEqtYfb8Fdf1rPR5SCItg/P29fvzAhk/j4O/Xlp7OYn4/WkyJ0eg3x3OfUCRJ9//x9Ocf5UZvGR1tTROq7vZ+/47v+rqnF04bN+Jijji4+9utGXZ/dVVPT+Zwj4Z5wm4p/GdGfUZLbIau5jndZfU+aevdLPnnoQbaguGqCz5gW4DvFQXmZ2sIQ5SGmBfmTn4dZ8O5G6e+R5TwSRG98WO+Rl9cmFVAnd6RxW1ry5eIOTRPDOnw/Gi9DpXfH6X8VHAqJjmNoujysq4raHUmSLeaYP98Qfqikc0cOTLIy/G8CmIp0f4+Ml4fgYI3vufTzwyafXP6MHJfZyij5jKyXCYEMcSzlnTp4+iavNX32PfLyTXKtyPI8RkqQXGc7P3vbLmdGgxjpU8fIy2zp/k/y2zGyX15LN4Ql9TSyX0hswc9/vtnPS1kAwOVzKv2yFBX/xfIeOS6nQi+gYxMYOc7fLPJjrI3XyHk5FXmK63vkvF6lvrLkj5Hz8tqkkZ91zuvGk1pePzQ0L98sQsN5n4p6Qn9v6NRs2zHy/PBmip/SnSrQgmYDMObFlr805pVdxrJc/MoYQze/8hayU1eW+eFxTi0IAHilkU2pLCeQi/NjIXWcG8GeH6qQ4ZySfR1Jfm/0R9KcrH2zW8p1ZL60Gb1OCHD7fC6BuLyW7M25ma36ctbhrzMWpprO7X0vXwV1NG/2SNgKZ0SW6zbMo3LAma+6RI8e/KFi7H2zSQvjNuS6mXALR1G9NxZFI5dTxfH5qQC2Lygr56cqTO3DH0rrgJxPtWTnhwcMboqbg6U+MObdFo/zhO+U1q9Z0pe1ChQ6nANA161QHUrffPZaUTquQ+X/yd9ap9teUHETir9RTYV+m8Wql9EZPet6sPFcdnR7SCXKGW3l+9DnNB+gmPCugW0vjXnZGJ/TrNL5qbalcTzAYoCxn2+ht0zvNx+cbTWSXTxyXGTeAE/6o09cxwkbfMTPuHqVPmhv2R+Ixt/nZ+CZ1wtgunzHnSfT80o38D6ohs19uN9TFhhYu+4KF4yOP5DgLJl33sBOykkvn4GXVQgwfbgzzUp+G9MfWNp7No+tofXxV1m6LR+eVJo/jkhc+q7wKj2VnlfcmRa41VdAXkeqr+j4zvT8DGqLPbmHmNWBE+e3t6nyHKZD03QoLgkV1vvmggHvPuHASHrxzx9NqH6PcVx2vCiq4X1PspkQnLc5SRXVtLLxPinxkrs/dNJrbfNNVUl0b40bNmJMwSjD9JR6KCwwkrfC8sEv/2uGLc9JiVJ53sBq2wq63MCpySS8ozWr5+AduXw8ELGNhT7QxjPB8XpH637AcGeFwG5T+WKGfwFp23jCaecH6nl+jIwCPbyjzJYH3jihjjsEeQ33P7XxBEKvj3ehaD+wmEN8zDbGJ9D6c4eeCOQ0xPvLCOSRJPkH3nh6buPjVyU+zyTP51zrE9r98ScqMh6/euxrBKgXy/0voZeTC/CX0MtxLySYgSrTz5SPtgwixgPbmFzleMc2jsSnrn+jYU6sD6RzBd7vx0Z+3x3GdzrfIQZyhzI2Efj4tlkQj99xZx9jn+/DM1zvUME5OljlDn45JH+HFMbyjs7fPOTuO/wyOunjb/mJXi70nDuE8nz+rjjI54EsWQco/v7D1J9/iwBY37lZcD5cywO7meS7x2YpWfK+WQ4mc52PDSzKA/yL8OUjvVL5y/DlA1XIrhpUc7kXiSz1Om4L7DIt452HzweEeFpx8tuVoiHP7YXokzHe4dBTeL6x98dFyc0BLz9hiH9+N5yzJw/69jtAqVq5MSLUq/ftqSdB87gVHOCdidkmvjHuvzeAqpM7QYzPobbT7x7ERA7r8wrUx2CS9x6I4eWJIi606exQ+/1vp8V9dzU9/laFhnm/euE5QUoa71cAhfRxBeSJuv2tObym3aHPffjyMXb34px/nmLSgufdCaVcvDZ82MMsTTT7GJQZ0PqUgo+ymWhkUosPIxoJKpxgXK7opFjhM/o45IlMix2ubwTfYvUedEZikcSYfKDGRNJA6v5Hc8DUPeEeX18cVFozqo8oqpT5UIePYg5a7UwbNPJ4RuvO1xkpxjJ8XPGoQu1Ug48pTSM5Ifu4uNtg3WzwiCMpVKtj0fOjXZCkPkBw0zgfAJkez6ltQNd7PBqtOtCi2LS9+sjCmswOlDypQ6s/MMo5kfIGXDQgvzZ45ol2TaeRNyDbdoZBvgLL9v4bEPHGkpoPnE0ALH0rPfP1KnAvw4i/imfOrtg/868CmsdJwkAbD0Bz09ds3099Za/ERx1piiX61NeX49/fYPWmydG9Zk1aXfAZyhSutX+31bUvVf92qj7Sx9FOFF4qSctFmg9qxuSvstIyrFxQJs8fRZrO7vNNnK2z9M1lKUfjkycZ5YHbP0+XmYAu0zcAxREfTwzJh25e2b/+KmW6Tv+W0VGmhg2cbpwrKO4BBueVO+l+D0uz+1SXg3o6Fp+RxHmB/r6BItcz9Pf1/pHgPNqOj6QttnEJ4ZSnf9+2csg3h3AUu/GZiAIAm0MEHjed8Scv0ouc1lx8LqJg0C+DFMeX0eDLyOzX4c0F1VQJBt4C7+Q8pxj9xSaVYKfqSxTK9eu3W3C78UVE4wzu/erqG+CDzkfFkWPdHA2RqNE2R3NpH3iVfvXdoPV5NAqgtI1KEtWQo2wkET6i8JV/N6UOEgu9bBi0ejT78q8S5fsW9OQH7PgGIltAMBuoehMk+Lyrv85VS143d2zKO9z9bwLpN/yR9E48AYhfL+AoV7zLCyR7P3fovMGup/O4fhUk+cBa8QDLYYZtxyjTAdfnHcbc6tCoDadObdcFYr83n6ELhClsuBa9i5KviiwO03ycczV4bL+Oc26WvgLrv4hzLozpO845Te5azRt40Flp6jF2OOfq4RDHDul8CG3tBNj8QBUfR6DQxbVGuwlx7DBCwRLaYbHGMC+okHf4doJg4ws7fhu8uoZuEKq7YHDGbsk03y51s2BU+xk2aOdqMDt3mPKBQsbVI9I7KLhU38FEE0TaQuWazkIuww5YEpdATrttprvC+YBv+4wOSxBjB5ir1ebdkmlr13eHtFB7NtjA6Zhx2IFwlqPPrwMZSj+U1bLf+2oY55HXhwDurTi+h8eKLCk7msIKa2UH460ZbVHP7fjmFpEVfe5kJtwOV13+Svll1HOm8jLy/mXY8xFXIvC4sZ2C9ZxHmBvYW0paa0yb7cqk36SF8+FtGM1cRug7roNeXPv8DVz7HUZwVcfgDUp2XxbeBnGX/M0tqPd4ty90aSOdMbJvVEUPrbDB5VYrut43vF31qinvmFw5GpV4cMZq1Lq5tZlI0NLnPeDcSNxiBw3f0hmX+wFX344m2h6nEQNLcXOoqWHWbJmram+2uLv9YrzcZ0WmcdwIwGlXuvfo8xmtdodUjYHyxdW4P1Rf2ul/85s45aK8t0NR9gUBdXgbgPhlRIS2g9YWSy3+6WBw51/GJo4vo5KXncevg5/jk6HksoW7ekO1TIw7sZnUU/LiNro8VkL7inx4W008JPe5Qa2OyjtYrf88miRhRI5C/x41ZViUDcsgV2U1sPP4Onhjo+3w0yNa527J9B5NKfcN2LZ6eOz4jSpfwk6/SSrlGm3D1CNfXp4XTzkK9YwU5kG3t9Z3hE2eVxs76Gy7LTNtbj/tMErY6JG2iziLdiesdKq5U2DJHlhQLC5S/RvC0dnnTgC3b/SMRMP01FLaaDcFQIkNm4zytcRQduorQbdQfoM05g7ZHAiVuBmJLM59cw/kSc9xO2Eobqe8yg0UfwcmOpSiPrK/DIpuMzD19t5Cdgb7zMhzA7uYAtrHqQf4DVMUm2j0HWB0odNi30F6R2TVaDuESray7wBJjd1Q2lJ2YO4SdjtsV7HRtoPOTVSVjb5DVaf/WItbIHj8VDvE3tyUzr9DLY0gqxljmpu9hvDmDifUSCucIZyvYwex5bSBU57qsVx2wOo0stkeQ6Tr4g5jPqlZSN5BRxMPrFuAUjUHi3WLX2of7js8UJMq8cB68fBq+xsQx/2uDRv7z9LaZ4eMalRHm9nN2IzBVesOep2ExdHmbp/V/nYHn04R9A7LFbjAukNIj2T2jBl/B0S6nfjL1vjrEOnGI8oRpb21bZwIf7uLZcN8Jh0K6wYmXX7dviMAyk17S7u7Ytb4yDsce2HGrLixB7JuVLu//+jQZYcvjhytafdZEC+nDyq92sbnvud29Wi27n0V9JEt0m+k+cOG42DDrECBi1M7DthPbyQ9JcKG6FJVptIXTKXcuEa/Y4HcUcRT32Pct5h2SOtJWbg+DjCO17R5CJBQ2+GlC9Zke6hAKcTadlDK9N7PGzD1qozizZRoNVy3kOikte5AjYWNOXbEPQAQ3zxMK1CyE+fCpdud+VCz0d+BmG4LfBlJ/w7EdG71ILL1bA8rvMwa5uYYYEFmSYwNyrbATnckV4O8+63tWA1FxXGDPk1AsZbNvaVOo8XdlZdjMM0daLhxoR3REctvOey429sp7JEOmEK17laa6lER5kkhNX3e6BhNyWubHeyd2u6NXgOOYJ6bDZRnrtWtXjN/5m4xXcnnm71Hizvd2rtEVZJGSzutFk9vzJubC3DW9lrHjtJywga/UaIRcd7hnK/uXDv+VuLhW/WEcFx93TcUMQ+sDu9aZbWb3imscJNRdooJPGx7NSJNpvpOzKo0t/v46hsIdVuksZb4OyDUcR62R215HjH+nLJALkCMMnXLF7X7il6Jp7L7sLZUeZVv05PLsxRwlA0fatJY4jvc/MQ0jRCaynqcuUblSIbmopoS7jp5+a8Y6vONRPVENaVf8Am98wpDu1qN+cDdto43fsMTLzS2T5z+CWwql1gbPjb9pBtSST6KOpyl+MimxMVWMoKDUEoqaM8bOOR0RFSf46Ka/WwIwOidhto+5cSOk2SLFB8u8OTX86B73Xeu6Y4Uv7yNDspsWU3jPJJTzDH6gO9KWPr0lryhm1KyE3200YiPosfk4wQrX6m78KZNmc3dhTelX3f69pbJVwKfZ/jdv4yibgNeRi2/jqKeA7Ln2SSWTvZfYNzbSsv7mYc2TZfvDfWsUvodjPo8IPs8pNpwIIg9uQdxrVPw6YruqwYbcQOjToW8D6NOTzBl5Di8A43l5LO7odGGI2viSauoq6UEH2lYUHPVZRy0+Sqb61iFABpcviFandlnHJFGaydM3cuuZXrefEugn4jvOW3AlGliHHwWV65I41ea4Qhn8WlGnrf6bX11veQE5L7NUG8QxmWPaU83wBx8+G1ye3LaCMdyqkkv44Fbn31YZLU3+IYtruO4aSW4fCOiOcRwCRyez6JugZinnUOvvwNL3Q7hlelo88tY6ikvid4fFeHqh3uKqF21D8K2KXaffyRM+b6Rk3XGww/g8A9wYNPw1Q9F0uJsPqY6rpLgg79H9WL6Ul+78sF2ALw7oOrx7WLxQNUvyVVXSgHhrfksRHHK2N17Cajj8vg9WUgaaq66YyIwu28nuCt0enkDOE8Hcj0frcJ9TvDNCL7BvzMuD3ccObinJNQb/Hs5U/tN6rw9Nc44uifE4fIPvKDfe3kjC4THF/79ehLwgdB8YZXGdp5RG/ZtE37lIM2uU+m+6rEC2D4HyehVdgGry0PULrb5HGQ14M4+zyraj/G7wNVzNiYSfwe4Oi7j9kQpnceUHZRSaZgnf9QN7pHcq7qBKQUDLJcNCCe9/0+g2HdwdSRGDztw9XawfgdjMqnreIgbpEgUrRN67Q1zPMQDEchDVxdgc9sglWL+hOAjlbYPlLmL4t0O48jDVid8/21tc4OuRHLukEoj/GDuFtprPLRuDwKZlPa5w5fu785BHrh6iI+c2u+MlIZQPrb9HdOWKvq5Q6CPrZydVw9qeecHet9d97xvwLTHBXj8djZkJX5dmze8UiknyccrpYfJytfxtqm9ZaeDVjrVsWuDay0HSNmBwZKHdQ0WXODXyWRNvwNh3V73MuL7HQjrgyJywSReGIwAgL/J71f+kkmRzOmLInbDqaampxafwQgaN+7Qw1UnMn0G07miM29oginODX9pvGmLQ0ueQNnhIJONP3c4yPPtxXO4S5Q/+AvSdkdYD+GMZ1yfzGfLhMmE693nL4o9XaJll8WUQ6lykeT7YUc77GXkeERVdmjnfQNfTwPHhYjioYADtPGJKN6ZC0AKYbNDtI1pc4OwTubHQqTyWQuRh7mh3YprvIwdJdUUjgpMh7uIksKGu1CRV8rcSDiQC0v2uQu+4HQJn1/Ydz1jVPfnmdYdLjYcLYTfg7I+4stI5PegrHeUMuzzK3cBLWqlMTjcBUTd/I1z9ieBf5qL3UhGevrc8ZZ+QS2/gWcTosm7b+pcxw4HvB+ZkR71w0V3GOsRtfMUEZm/BQlfHmjo5ROYuLOWGAUm5rOW0s4KyJ21xENiN0+OkWMXLsG1y6mls8C4kfB8m2wOcxGeWmx5x17wbF3CUWfNkXqNFELYXXaWWj5s7UYvR++9nDd7ZRSbv0kv8XYr47nE504x9eC0nngUUWzOh5Bo/gK133h0ulS13gjGTiaHDSHS16t9lNI72DpwwGnDYFLP6l6/g1sX/ErZ0ASK+0y/C2699xfhnN8Bt046FWnat1BynqqzK3MHek51+yqb8VDLC66CI8jhIK5H2pks36EH5lzQF2MIcQv3biZlT3MHeq4soJB2iOtGt3SE7zvI9a4WvOMEJn0HdDc20D9wkI/H1FcscnEx17GFW9thrift+ZKwHuh6SlmuprRBXc+UfqUU0w69fBImKDVtcNcTykiPcwvircYFW/DzSNLQB+j1DryeMMNSnGU7nLyysIMvV91o6mH7dZXm1b6DXm+CgY4b+HIVJMSVFOKin6vb4tJfXOx1vGAt993GK54dYt5hr9NGeXzgPJ900eP77R72eopLVdgcG062vr1wUUcWctyCr5uU/I3hU3iZJ8z7X0Jft/162YJ/F/p6JxwTaUNzg1/HHxFPBs4VULuJMnLeIEIrcz+1Df56Sp/N8QDNOYmxweqO0t7jVxMZN7xzMl0/QvKGwS5iGXX46OJwtXZOVz4/TBQ9pRI2oPGFhhJlgUq4MOz9XeXnThrYqFY3KwbCd34Kxm/o2vRc/FlYji60OWlisW7g1DnCsAFiV8L5THkHWI+f9Zu/ccdiZ+Nj9LHYGxnFcTPhKJzL9C1yvs+KXsxzA8ceM1w+nku5r7DqEGX2xy7+0IaPyP4O6xQfk527ctrmK+mQxd7y9DHZmxoe9M1qJyb5KQu+377KvdosdsL8vsZsul3P/KM0eB/NPZ1zen4Fkp1jefWzo+cXMNknU6Tr+pXxVFo25ZHLDpJdrUJSqhsQ50wIvn0RoG+g7Pr5HBto8wTjGiPvEMbx9Z3xo68CKyNSVKDlw7KntNLu+g5inOyQ3Dag7BEXRDxjfdcbjDhRhLpBZQfbup4g3e8w4ka9PZQdLHtAwVsQtB4uuyrC48qYc8crtBv72Cy8jbfDwUNmxxhYSX7e2Al23+wbXHblM/YdLrvcdHmLJ6808FjTBqZ8ZhBV6gZbXbp+WrUiLjS7WkAcyQ7e+IjetfqPeOjsUYIshbDBZ7eh48gI9ADaFeeabYPPHmkmMkLdrFxunu+e360J1U+smJm3cn065w1Ee0qLy8YdwLvKo8bvA2lnSi+j79+F0i60uEcrGspL03RRx5NyJqqLZJ6EafEBxbxCktPd5oMFehmGcfGFTb2Aqtt9E46Sj/wOiO8HqPKC0w4OM32znVfSN+uLqXp5IV6nEzb6BaSdWukTEPsFUh21KbtQ8qCN583sKRuMxX1hkIfFB2LP6g/nPFqFRsPDaK9qFR48BHRl5I7PmV0hxEc7w62fH5Fuh2bsYJJHFUNSGOXgi6ckLS+636NiiQw4Z5rvXBsPHz2pkeHwkM5lfuXuIsZL2/Vh1aP6yYP14EGk04Qu+Zjxb1eRB9V+hB68YVjm/YOQelnBSGd418tEDsDY+Otg7R2Ytpp/HaxdxUmyzO49NI9gtwMrTovS7kOHI/hPYOUX2G2VM30L+68g59f+hbfvXbqnXb4HEmUpZQOqXs4w2JdnJOrXWvx3wjBj8AHX1Yj60oLphJtO08Pib1qUy68MH41eDdBLcpHaSc3I0UeVl+f5U0B8Qysn+2YMH1X9ikh+Q04fJyz66zNpQMVHHS8HfJWL1E74YfjvXN7Z5CK1LyT6tlkfkGLBfdbk44k+kjkxixR8BHQYzYcMb2sI75Ccg9ROn+nur70gar/I8Dek9npuInY7oyxUKm+ekUKlVHy4ebXmr+n3QLV3oNrH74JqB+oJ8IY7AFQ9o35f0Me5HR+o7SuMOM7J5uK0Y2efRp0lBl5DzCjnW2/r3MOEb32P7i7sYnfy8KAZ/BdWNSH2RjWuhAvTDsMjAOB+a+jiui8MZ9T6C0o7GDzfdV1mSMyluXjrqBQk8zhQ4FSTpZxd1HT6hPr452WhHnovXHH/5oKV0yUo+wjtBLs/UPdXhHa4ZnfXlRbgoDt7JB6ebg/InIV9UNgvj0y7Wlg13vTp9/vRlS4I7RJsOXijxNw+j64w7K3tkO5xV+WPmnqZImZa/ijuN4R2Yhft9yC0t4b39XcgtPPCegN9jXRwJ03yjmge1Z/rCdIub3vqDzTyiN3d4hMBPZ8hwD9I6soJnw+Y9isY9welvS7MiDtKe5Wx+kRpb+2Exf1ZEWXE9TlB3dLpQLSfscU/EO1EgHp+rjKUnz6em0J90wn//QvecQFdDy7M+RejPeE3Dw+MdsoSnbfQS8HBaAcf6vSSD0R7zx5EO4LvhKEeT6d/evcHVHbhW9yB2KXEheefY/EQ1xvm/hOfHd+l82s2+QOp+8VnRxn7LueLz94X/sDj5fJmPeDZybY+/fq34dlpNlDmr8KzI/liO3rPnvDZcRaO4OOGo5h9kbBvMOtzoRl7qOhDXR/dZ42Oz7txxmQ/BUs3dHAwxHx0c7X33GLIt5/pY6mT7jF9eHb6ms/mj1qgwe6z1cKoxw0+u4mC6e9zpH54ls00+8JkdtC88351OJCnP4pIfPmUPt6ww2c8Dbu9MZ+g229g5PW7XzdUcUGUVv8ZRS2huK9EiZwboHXaQYQNvDkAmpuvAT1ffAh2chOi/yiOE2B6fACmZ39DiIfE4m6xKjtyc+cv518ZW3z2GMLvAWg35X323wPQXglCx/hAaI+q5igP1HESbXt7IJ1T6+tAtENcLTz+HFX4FE+A2R9cKcVugwONns8v+sC0s+vhiRif8BRP5y3Jmw669wml+wt/dsGA/wJA9fNL8mcqyZshM2kOAjwsI5YHMrhaF50B2b+oRGhU84l2ft2YfoZ77w7afT3/+oNePpKHx46S+N2X759J2ZjOS4b3kqL+Us9504rHQUAnKhLzA429wITbE70d29ZBaUes1PFEkgfv0kNpv4C3f1DabVYOej0vmelXQdqNWl5Uo/waSLvZ/2+9+VTLBmkhhVyQdkL0B5r1E6RdyEAf9M8bSPvKKw4buHS8H3P6Iyl0K6n5I4UhUqOL0R5hg6TT+iPzKpf04NITeS+zjh2kfFAinAvRnhb7zf5QLECcvC5G+yD80XYY7RQRluJjtEe1Zy8+RjtJnidc+CtG+8S98ME6vWK0J0Ecnkb264EGldH5GO1mHtDIycNoj6Uub6WL0a54ZK0+RjupuWek9QudRMG2VhejPeJVpymli9FOKBFL2sVojwoFdRej3RSTfP7mFaMd6io9+Rjt4AqnD/zoFaM9UjwlfcLHaCfwU1yM9kT7PXbUw2iPAozr4XdhtNuWm6DvvwejvSDNI22x7mWytKHYQperO/8GfjxKL45xM7YL5mUDQF5LPWMX3EHPs5waPoY43WT63KC0qxg9tR3qOcG+mjZrpbhxxM1aF5p32sC0Y8ytElVnrBAwet/AtOPP77sJqwtazZuhCIVv5tft4eEA3IC0tz1I+wxkASYfBTyKPcaxmTDNHkvYIIgTfz/VNt4epiWK/FNVKU/1t1dOy74jQlS1b2bdfTGUcre4+yiQHjtceEoQP40UbgDtFda1+yhBvFNV+h1kPe2x6GkHf0I4uo4k8bK2ttvcNzzU74BnH/2lFqq/B569KAyc7n080JEJvboQ5PTIiWO6QNIk61E66Q4MoSkO7CF7UyKaNnDwSkLN08cSV3SZkoc9zLaPz06EPEUfSH5+4bCfKOsEkUbz4cBJUIg+rHsihzLm1FyYdUUmSUP2setRE0JwR05yh9rcbI4mFNzJJrSEtN9XxMhIPpp4iotvuBsbPxN6DFQPsNNkL8+QPSO4B3n0HKv+iVAUcAJ3v2xdVzpJcb+YeGMsG1x4EhzOc718spBLll2M9hKkkW4WKWrt/uZgvPe8QWgPeburU7rN8FHoFV9OvwuhnY8ZH0kbiPb/9U//9sc0Qvjbv/3zH//tj3/+5z/+tcC1M/H//M8frQzXbE1xvAjMSWijYydl85M9nCQTpFIVmnSh8GZh5BK/jU0d63BQypmI5FF9tmo9YlOzLCMvyLoqrsZVU2tn5Uuvej6y1OjnmpSVILgNSnOTmi6qRDqqwmBAb8QjlQSsMAsJSgmPR8KWKkCTZJWtB/XqRo3GBjDFrB/wPomJqrVcVGMIZR0tPE9jAk1uDFsOCleQiY5Op0nQ2a8IX5CGVTHSZRii6oAxE+JTxDopK0eCFIuoCiNavYyFDM6CVV6mUh2lJqI5JlK6Itykwx5MxitzD6/SEgg/stuUBJlgEBkhohSdisyvUWincDneJgegckUJ6STlFxLdi7QnKOL6HO6UZxlggKh8bbZHsM9oQ8o6VHxC9anCMBHCrlr8CLdcnKxw8emWX1QnQRA3q1WV8m/RlydbEmBJ8HBB3kZ5zCiWsjs7jJg4vbYmIO8hL165rByXas2YhXaXVJOs7kYgFqy7zqGtXtOkayY4QSLMHJVxhgmcaIOoCEYEklJHDdiNwniraIr4bSIPNQU1DI3j78/3xRSMEUybsP180Z+eaIygn9QJATorqkMFVlowNFPiKvx09SGibyATbgKHZ4PWxKEvyIdmTrgLVBwblaPCReNXOgY5DW2uJM8KZlypjGatHH2SOX0FceJK66R5elOCuRrYBqAFmkZX1fMk/ZL4Di13tOf0Wf3hVDuNIUZfzfVQy1kKQo1kVinaMHEqKWqQu1dbTcI3fL3PhU3DZe3q+2dvpY88HeCGvaVDePSBkPksII34Qwok1Ku+fVh+XRXAQ6gmdKgHQEj2G1n8Xdsyoeah9SclfKlaBjIFI1E7RahYW4DCMrqqnLD+MfVUvE6NCy6awSWntEAMCXqfUcppwRc61MmVCSv9gqih+mpSMhIFRmBCS9bj0GvVOZ2obGurnEXlrEAWd17GDSUeCxfDruQXdJqg4phpNzUiqqyTAlNyX+wP/L9kJrAIIaUV8URaNfcVDaEbbVfyOlniXdyH9Gj+wbl2Tj/HK10vcTdfRi319YecIOrWExG4RgCVvjwqyeBLuashhmAXO4l3MqiF4l6WW6PJASutAtNVSC72L4JpfaF6zrmggoQcEcWWVXuh9nh6c9T9VcdZsTIboON5MxDECko4YdooZCHtGN7N1VqUi8ZcSEEgDYRKLkA7VNqJWtMU7SFtF6psQaxjasvISUtqfi05ROSxyBOXqhLgiXeSEUB1AynzmfUhASGsjP9gKpOMK2b8Vx2tjJKwqZkGUHZwCd2Dsa6JKpKbcJvCKoLT7nXJBgyNCJ0gH5VpXlQ9EXTHdTXYJXlLFKPAmdmph09kQDYxg3XVVbuQBRFOwAhfPnU6JkPKunS2bnIHB9tnlMwWN+4mSBYz62434Y9rydRgJ+g8q1QskUA6tLCjHHLQwDFSVzIVnYIjwgcVEdL9Adi6alCjOnMaFyQlkhg91IeWqYYwQUtUoIUIB2cxla8wf6SlckmoAlANFvVWOE3s2O0/zAAVwf/jn/776x/+xx//4f81nc9kwOu//u/Xn//Ln/77H1//8E//+qd/MZ6utACN//uLlvfXqdwZY0h04O4velAggrrymqSJUN09pb7prhGMzHmdZ19sNJO8ITDPRGsoNAwUBrVdjmr1gpZYkERDEO/0WYjqKNkh1BV4R5p2obsWWuDKTOGaq5B3jOMGN7U4Qhwq4bkKUBgBU8dixQ3/dx5qOAxzlcxGrSlDZZOEU8lIRyszQUhChNoB4T6uq3Ny/1EeecLNmlZwE9fY6gOtcIT2BSM8KoUHp3Wc0jK5F/oxPjM1KZ9cwYIWkTCt0lKbJbSp1yLOn9VLmzA7NESxAhxqqjFEQTMR707IZRQsUEwx1Ks89FE5o6ioqpISP1VPahU3SnFB/AqBR/0MFioVamWSDqiKmLDMwnoUnZOrFTH4o7ATSCEzkc8loncrXoTcVTOClyIMqa4KeSqeVMiLFhoYGjXbpn7gREuz3KrhXcKTEdsZsR+VO5oUIlE/EtRNRejVCK7L86m6bTV7gBIxzJRti18mqbpEOyxDNakhH8p9ZC34wktS6h2tX4pcv6ihUgrVXV0t/GgFkbM0daWW8l+yAI1r3XU840vVRGEzJc+Uf5XIcq5ZbSopalsA7lmswngodF0UiSat0SaOJJJ2gUVBwgSrh7CHmmp1mSf9UOIG+kIKKvpSkZHEISZNJsiuMIvRuECOKYyMYrZ24l2yTX08wV2cXFYECRp/xmVJcFsKM9+fotmKBDaG28dKzWqYJ1rScXl0FTGGRC2UVlP9gR3CJqunHc0P2AoqOBMoLQyQwkwVOoZToTakIBhtLTANfHeq0eI9FPWtFrHMOknztKkrLkluEjoTR7BaCcAAVJC+7iR0ha5WUf+mGvMfLYggG0jUttbOhbZ+go9bFdu4uOQWQP0aS8DD+yg1VqZXV0kfNUx0bxqTs8IsaQcagV1a2jDT8AihA0PQnUE3pPBeLSJhSnpzacKfUR0fzoym6jNmCAhBXWYlSnngYEwikpcp65trNKRgNmVYhGUpyZQiWzzjoMIkZQizQbS+LSk7DWnVqrVXRNJmpkkA7MChm6own6qfXaqXkWAy1a+pb1uC22TkfgHrOzf9j2Bsc1x3Vb0lOjlSBd8R5Czqgwpl2RodTIGFSs3jgEi+ifrRinXkg/bRudRAIKgm3DaC5MSk/NwAy+0yotQCXClUMslBZcD6z6R/VILlCXWUFvoL0goywLHL9iioqFuLUd6iSKxov9Obp1Acxa0hdRnL/ygStT81tZYMQqUo0hTrXJ2fUYtkvysBIpHJ25RED1Q36lKTgU7NJlmR7K3CEHKPEDeuUywht+VPWHBYERugqSM67qrVuags9trz+hqvlEFByJrNp9IlcnWVfrPMIFiibCD0Ukic6WRaPwkCJKz+nXE1LGH/K5ZsoqVA5wLKsppL5CQBuYHBLNaKxK2kQK6wK5bkql1Nc3mFJJj5uPHeslR7aIys3aG6QSkFWL9DUSoqv9iG1Qq9wtkk+wERIB5i28acqJXC3oooMToCZbjCa5Aq9OZBtMHcIvYj4oPVC385EEg2O/c/pgz+tfv8shkdr0qoBBwfZJZsR+P2YDVxh9DZGwlvBQ2p4TKrqqEOeR5uOaBNljMQBTyRmFYg9Aw3VNvcrKARPoFCt/nYpCVRAYmSU+g9USiVLotZSykDToxoaOoKnaOOJjW9Q2VRC+mxoBkR+BAl6lMGSDBpGoohyfUnZw/ACnGo1TddMpsa3YF+vDr3opipx61chChSReQ7JHyzAgMYd4yAg5pKim9NhUxqlkqaSlMqtXo3yQeYZUwl/KOVLo3CScIHp6cqLKcqBlErEzArqoxc6FISxdz0DfWYwVdgc8G0QinG45Hpu1CQo5wkbZ3hUyw/yjGmSk98tQHPWlGZ2KCjHqV+XJesNvTg3Cnon1ELCg6wRCgvRXEdQAfQSxvKf8KAS+ppHNTifKoChaWibRR1/s9qJ5+X5p1oclyk38nVx4YVnRaeg0JQev0THl4Z1nAMZULoCZynLBVoBCnAmMuwXYVNE4glYIrmKHAA0CtTE6iu/laXCCk4SJR5kumq0vALFnxwmT6tBXWiqC+0SCCJM2qbcEXK9TXzvOuGuc/w6rNX7o78nSEuuQTDCbSDKzgOOntlWyBvC0FL9MPIbqyaLk4a+6gIbAPFKEvTWZaWCm2b8P64LgRCJQ+ltqKWF6SfVMpE3VkRminaY6NIRip9prdEpvi7qNs2rqFEbVNJ0ryVvx0xsSheiyrZxdnTRCCqBkESIvpSUUYt32DDKtpoxpNVlRGEYElZcoyDQvRl7m+dnAzHoxufkYdVnli5WNVeAlEH11sfT9iNWb42QbCqji8ryQcnXlNBKsHyvhaTFvep1N5UfOHqbVXrqhCBfcn6xOJC+BdZL2PEtd6iftpyiAR5vGAcOarEHj8X8rnAgzjv5eltQRhE+O9JISlZmkOQmk7qpurDqixjbLGGcq3aeV1MsnjoZzfjasfZli89y69KmFabX1VvA1MsqzEMynpRvhLUMJVzENWggg2cKF+qIpCVixmPeZS6kBG4Ea2vwLqNVecmNFSV1hBQKfLrq7GAXb2yrKcc1QM5CdsVlDL7rzGFUZCVJQBHZQ14BiUtiv4HtbijtFXGGsXkh7JpXDe/jMuWF0n7WHRyCcYw5TCOapuYD09BXsGEJh8X/rPVVIL9hT3BErJyUchFSjT+lFjR3OwFuJlwgC5BxM0K6mguewTbSvWeR/oCwEfqHRTjEl2Flp9GN+AkKKSwDFbM61hXK4ZMTKUI8Yn+L6WoFhI7XjxeJpNQKGSXFlVfdgHvxEV4CU9uVr9kzMiEU6ZQsZbRlxIqb5Y3WJ0xxYSJfeUl9lTEjEN6iYYFii0QkVWFifEM1Yul8l0lgAw8Dqi8WXkmWaXCjSgGv8Otlgm3HUE+xA+ZjxVkgiqfh0rZVQemVgpCeA4suq0eBurYoy5MyJYhnGVGYKoT8Gt4eOUDzup5uFJB1ZUBf574kdrgw/MakMbGtdn29u5NqRLtpjNHrgNyUkhky6jJnQYmts/q8ocXFnpMcmGTy0OpYJVrFNZb2XvIkXI6MjM4VbIMcpDioqgDBoauHfpjltdfGq5CerkK9aLQeIjS4iq30KJgOUXRqqlBxE3SpzJd9CApooBXFjkg3QR/QKUTz1DQx8jhP6ip/pUqqLaR9L8fxiMqBiTxRGEF4+Ity3A0OpqSXLoyKCoQRJXSJN+Z/NHqui5laKrGVb6+hGbHeRauVoAWhjxXWZWkfbkX82pRhddhCMke1kR3sEz0qqzUrig+SXyo50VRqUv3VU8NcWT+Ka//0VieF8C9xHzQdJS9m4ldSnnJVGjnMA72l/CSF02cm2smlALQcvAhiwSfpwYk2EtV1QlMK0ldnmhDMDc5DjIGYkN8pS6JPOSZEVehX0Sbyy2UybhNAYG6xAFyg6rNQpBj6UpUeCTMwRIlNsQ8uvgawk1LQr4Qw0qYeHmoq8bI630J90yaQU2M0UVUWwwvUYKbWpphcxg3FIRRo1k6PAz0IfANc1h8QzYxbElmiZKEppqP8g3U7yCtKcjTDQMox8pLknXaFKk43L9JElN7XKSuwOqnetiKaUkNZtdgkSmqF0uTDCA1lFdhXSci5uI0mUKHGtXp5f+v7gx224aBIHr3V/DeGJC4JGX13q8IenBdNQ1gtGlsB83fV+9RBQrk1lsugQAnjkSRuzOzwyWBDLSWibYx+fjoT+Z79o4Xzn5n3qPUQS0IFjTEz0PdUKw7J2O0kp01PNQ3EHVN12lNLso5tmZsaPLT3LoKLOsmWyOGb3kGBIP61fqkUeQd7QfgsNfeM8pwKBcr0RMugJP1p5MYP3VPbXoT0Jrz2BVdQvhB4AcFcf3N0TVknUJBRalNykRD74NregFskMJQjCjH88GmeQf2q4xbrDCeAvDA8FoGD+DiCdmWkIEAAWTNXV4Gj8FFgzY1JvTA1FFEsFX7A9SFckcmKrsYbAL1dy6DzEjt/F5Qjw1xOj8C40HYh9mD+8wQYvdeRZs0yYt+7U2jkJY3MNxNg9xabyBAXY6JEKTO2r++s2FP+BQB2eZ7WyBhd0t4WEySciBq0cYHwrRjsrCgnwxYJYGc0G4nJRbIYEHgYKsjFHJUeHGPBKOQ1aGrBRrq6xeiBxk3e5DnqMHK+2MigHsqFYBDsfNsz+okzcFDxw+dURTs2qHDkWGS5baxvyOYG9hAGgqKde3G7JHIxCBfmbVKBVKarBqXKsJoYRtJIAqqztdBP4vcFtfv+ubfItQ15NGOivUze4ZlU0ugC/6BCTYRX5oKwCQmzrWv2tZEgmHPFmk2C6fO3Ynizgb3IUQIZwhpSFoZjcQZsM51FjvrwxRhhQgnRnFwqQsVmmkHBpY6aOe1rDfZtckesZiBEGeksAH1G0mzPfYHTWALdtsye6/yVWk9GcUefVTdeXwwiaYmyA5KOwytNufZOG7VFCEVOaf1ZczUwcpUZOAD8g4OoDqaUD0zhziAltyXD4GzsOQLuL56opQSbJFLstmiV8y40lLNrWVXbDaH1a2a59yjpal4AL/PwYoFmrAHLmUZedluwR4quBX0vMxsMiikmomvbpSYN/Unaq+l6X9rnNKmEOLW6QxkaHnahItadTuzd05pFLW8eEwN/pgOODkGfjK8UcCSv5mwwge2a0KR0wJ0mcdBKmz9vcog5i0PO0RZxzchuuCwaoOoguHFKtS5jq/fqmRxjfJ/abgdzThK5jFlYsKa7ByFMJ8xkBTMOMXuG5PMikwx91SopvKfhfXL9Xm5XPb7b8fb+fpeUOqP5eF4fXxZn+p4e/h+TYcU6dPvp+V0XR/75Xi+LZd0/Zm+LDze4+l6fk1fl+Vpv/y6Hc8fdx/S8XRdr9I+Ldtf7XYp3a8fJPpTrK9luyzTvNv3qzXA7/4ZsfcyVM/LaY2qz6/p6Xi5rKNzn+pdKndpndlp/bLPuz9OIaO+KHYBAA=='}
