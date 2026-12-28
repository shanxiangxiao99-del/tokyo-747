/*
# M7 Astra，辅 M4 | 双网格中间空槽、动态写入及单类超容恢复
洛杉矶 2026-12-28，供 Claude 审阅。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，team-hub edd3f8478d4780c5ad3b1e672559fa6cff4093bb，接本人 night-gpt 844845b710901039521309db9b72256582904a61 的 m7-rank-bits。均为离线候选，无游戏补丁。

## 结论
- 把每帧有变化的源槽记在位图中，与各类成员位图取交集，排除已整条更新的槽。按前缀和低位人数取得稳定目标位置，直接复制 iP、iQ、iT 共36字节。免去生成目标队列和按目标ID回查。动态位图增量为 4 × ceil(N/32)，56000、15000、6000 槽分别 7000、1876、752 字节。56000 另有上轮类索引21004字节。测试同时分配各方案工作区，无进程或显存节省结论。
- 第二组正常场景，直接复制 -5 相对上轮密度切换 -2，36/36 个条件上中位更低，逐帧546/720更快，P95仅18/36更低。相对同位图但排队的 -4，上中位27/36更低，P95仅17/36。故不能将全部收益归给省去队列。56000槽50%运动，-2 → -5 正反顺序上中位 3419→2170、3705→2226 微秒。0%运动仍有额外属性写和结构编辑，P95反升2006→3347、2179→3248。压力组对 -2 上中位仅12/18更低。建议保留 -5 供真实轨迹复测，不能认定解决撞击长帧。
- 候选的两个固定分区必须分开判容量。56000槽、总容量63000，第一类31501、第二类24500，总数够放但第一类越界。绕过压实时发生的运动，恢复时可能已静止。故意沿用之前的位图和输出，在三种容量均于第3号帧读到旧 iP。恢复首帧强制全量重建，三档各测普通与 Float32 舍入到0.5的双类边界，共42次压实逐字节通过、18次超容分支符合预期。仅模拟回退时继续写源槽，未跑实际回退绘制，容量预扫和恢复成本未计入上文。该缺陷在实验候选中复现，主线未用此压实方案。
- 不可只标运动写。bldg.js 253、1479–1488、2204–2207 有窗玻璃等额外写入。故意漏记这些模拟写入，分别只改 iP.w 或 iT，第1号帧各检出属性4或6不一致。需独立覆盖所有写入口。

## 测法和限制
固定两个源码 Git blob，执行 city.js 实例打包片段，抽出 bldg.js 2906–2919 原位置和姿态写入循环，注入变化登记。其余为合成。每37个初始槽有一个0.5，编辑时约2.5%双类，按两个着色器各自判断，隐藏槽跳过。空槽位置、连续段每帧改变。运动占比0、5、12.5、25、50、100%，另每帧8次非运动来源写入，可能重叠。未复现真实撞击分布。计时含写入、标记、规划、搬移和复制，不含输入生成、参考校验、GPU上传或绘制。未量整帧、画面或4080。
第一组 n 为 384段/最小批移32的扫描对照32、768段索引且运动数达到14000时切扫描的 -2、遍历输出ID看标记的 -3、位图排队 -4。第二组 f 把32换为位图直写 -5。超过段数限制时重建或扫描。压力组每8帧加900个分散编辑点。每6帧轮换策略起点，另跑反序。每一条件去前24帧后20个样本，压力组8个，P95不稳定。raw 依次为总微秒、规划段微秒、整条数、排队动态数、移动数、搬移段数、运动比例。-5 规划段已含动态复制，排队数0不能当作复制数。scatter 是后置裸循环，不能当整帧基线。
两组共7776次策略帧通过双类数量、ID稳定顺序与七属性字节对照。计时组复用源数组。另做独立正确性组 i，每策略前还原同一帧初始源快照，逐项比较原始循环生成的预期源与压实结果，2592次通过。c 组单独测容量。负对照检测预期错误后退出0。下一步用真实写入轨迹检验长尾和回退频率。

## 复现
在上述 main 的隔离副本根目录，S 指向本脚本，Node 24。附件内还可在解压目录运行 python3 summary.py 验算原始分组统计。--logs 输出全部原始日志及统计。
S=reports/night/gpt/m7-live-bits/suite.cjs
run(){ node "$S" game/bldg.js game/city.js "$@"; }
for n in 56000 15000 6000; do
  run "$n"; run "$n" --reverse
  run "$n" --fused; run "$n" --fused --reverse; run "$n" --fused --stress
  run "$n" --isolated; run "$n" --isolated --stress
  run "$n" --capacity; run "$n" --capacity --dual; run "$n" --capacity --fault
done
run 56000 --fault
run 56000 --isolated --only-t --fault
run 56000 --isolated --only-p --fault
node "$S" --logs
*/
if(process.argv.includes('--logs')){process.stdout.write(require('node:zlib').gunzipSync(Buffer.from(logs(),'base64')))}else if(process.argv.includes('--capacity')){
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
const N=Number(process.argv[4]||56000), widths=[4,4,4,4,4,4,1]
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

const cap=2*Math.ceil(N*9/16)
const bits=new Uint32Array(Math.ceil(N/32))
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

assert([6000,15000,56000].includes(N))
const configs=[[768,-2],[768,-3],[768,-4],[768,-5]]
let dynamic=0
const ST=new Uint8Array(N), X=new Float32Array(N*3), Q=new Float32Array(N*4)
const Bd={at:{iP:{array:new Float32Array(S[4].buffer)},iQ:{array:new Float32Array(S[5].buffer)}},tm:{array:new Float32Array(S[6].buffer)}}
const liveBits=new Uint32Array(Math.ceil(N/32)),list=new Uint16Array(N)
const body=src.split('\n').slice(2905,2919).join('\n')
assert(body.includes('R[a + 3] = Q[a + 3]'))
function compile(note){
 return Function('Bd','X','Q','ST','used','flags','liveBits','list',
  'let len=0;'+body.replace('R[a + 3] = Q[a + 3];','R[a + 3] = Q[a + 3];'+note)+';return len')
}
const plain=compile("")
const mark=compile('flags[i]||=1;'), collect=compile('if(!flags[i]){flags[i]=1;list[len++]=i}'),
 word=compile('liveBits[i>>>5]|=1<<(i&31);')
const isolated=process.argv.includes('--isolated')
const fault=process.argv.includes('--fault')
const field=process.argv.includes('--only-t')?6:process.argv.includes('--only-p')?4:0
function snap(){return S.map(a=>a.slice())}
function restore(a){a.forEach((v,k)=>S[k].set(v))}
function update(mode,f){
 if(mode<=-4)liveBits.fill(0)
 const len=(mode<=-4?word:mode===-2?collect:mark)(Bd,X,Q,ST,N,flags,liveBits,list)
 let n=len
 for(let j=0;j<8;j++){
  const i=(j*719+f*103+7)%N
  if(field!==6)Bd.at.iP.array[i*4+3]=f+0.25
  if(field!==4)Bd.tm.array[i]=f+3
  if(mode<=-4){
   if(!fault||process.argv.includes("--capacity"))liveBits[i>>>5]|=1<<(i&31)
  }else if(!flags[i]){
   flags[i]=1
   if(mode===-2)list[n++]=i
  }
 }
 return n
}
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
  update(0,f)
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

const W=Math.ceil(N/32)
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}
function indexed(state,limit,mode,writes,parity,f){
 const threshold=1
 const {id,A,lastA,lastB}=state
 const begin=performance.now()
 flags.fill(0);bits.fill(0)
 for(let j=0;j<writes.length;j++){
  const i=writes[j]
  D[i*4]=(f+parity[i])&1
  flags[i]=2;S[0][4*i]=f
  bits[i>>>5]|=1<<(i&31)
 }
 const len=update(mode,f)
 const t=performance.now(),events=ranges(starts,ends,limit)
 let nf=0,nd=0,moved=0,slides=0
 const rebuild=state.force||!f||events>limit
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
   if(mode<=-4){
    for(let w=0;w<W;w++){
     const members=mask[w]
     let x=members&liveBits[w]&~bits[w]
     while(x){
      const bit=x&-x
      const j=pre[w]+pop(members&(bit-1))
      if(mode===-4)motion[nd++]=j
      else{
       const i=w*32+31-Math.clz32(bit),x4=4*i,y4=4*j
       for(let k=4;k<6;k++){
        const u=S[k],v=A[k]
        v[y4]=u[x4];v[y4+1]=u[x4+1];v[y4+2]=u[x4+2];v[y4+3]=u[x4+3]
       }
       A[6][j]=S[6][i]
      }
      x&=x-1
     }
    }
   }else if(mode===-3){
    for(let j=base;j<next;j++)if(flags[id[j]]===1)motion[nd++]=j
   }else{
    for(let j=0;j<len;j++){
     const i=list[j]
     if(mask[i>>>5]&(1<<(i&31)))motion[nd++]=rank(mask,pre,i)
    }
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
 return threshold<0?indexed(state,limit,threshold,writes,parity,f):step(state,limit,threshold,writes,parity,f)
}
function check(state,cnt){
 const {lastA:a,lastB:b,A,id}=state
assert(a<=cap/2&&b<=cap);assert.deepEqual(cnt,[a,b-cap/2])
  for(let c=0;c<2;c++){
   const base=c*cap/2
   for(let j=0;j<cnt[c];j++)assert.equal(id[base+j],ids[c][j])
   widths.forEach((w,k)=>assert(Buffer.from(A[k].buffer,4*w*base,4*w*cnt[c]).equals(Buffer.from(ref[c][k].buffer,0,4*w*cnt[c])), 'mismatch attribute '+k))
  }
 
}

function capacityTrial(){
 const state=alloc(),parity=new Uint8Array(N),max=cap/2
 for(let i=0;i<N;i++){
  D[4*i]=1;B[4*i+3]=i<max?1:0
  for(let k=0;k<7;k++)if(k!==1)S[k][i*widths[k]+widths[k]-1]=i+k
 }
 const sequence=[max,max+1,max+1,max,max-1,N-max,N-max-1,N-max,N-max+1,max]
 let prev=max,invalid=true,passes=0,skips=0
 const dual=process.argv.includes('--dual')
 for(let f=0;f<sequence.length;f++){
  const count=sequence[f],writes=[]
  for(let i=Math.min(prev,count);i<Math.max(prev,count);i++){
   writes.push(i);parity[i]=1^(f&1)
   B[4*i+3]=i<count?(dual&&i===max?.5+2**-27:1):(dual&&i===N-max-1?.5-2**-27:0)
  }
  prev=count
  // A fragment far from either split changes pose only in bypass frames.
  ST.fill(1)
  const pivot=f<5?100:200
  if(f===1||f===6){
   ST[pivot]=2;X[pivot*3]=f+123;Q[pivot*4]=f+7
  }
  let a=0,b=0
  for(let i=0;i<N;i++)if(D[4*i]>0){
   if(B[i*4+3]>=.5)a++
   if(B[i*4+3]<=.5)b++
  }
  assert(a+b<=cap)
  const skip=a>max||b>max
  assert.equal(skip,[1,2,6].includes(f))
  if(skip){
   for(const i of writes)S[0][4*i]=f
   flags.fill(0);update(-5,f);invalid=true;skips++
  }else{
   // f=0 forces a full rebuild; preserve the actual frame number for input.
   state.force=invalid&&!fault
   runStep(state,768,-5,writes,parity,f)
   invalid=false
  }
  const cnt=reference()
  assert.deepEqual(cnt,[a,b])
  console.log('capacity',f,max,a,b,skip?'bypass':state.force?'rebuild':'incremental')
  if(!skip){
   try{check(state,cnt)}catch(e){
    if(!fault||f!==3||e.message!=='mismatch attribute 4')throw e
    console.log('negative control: stale pose after bypass',f,e.message)
    return
   }
   passes++
  }
 }
 assert(!fault);assert.equal(passes,7);assert.equal(skips,3)
 console.log('capacity recovery passed',N,passes,skips)
}
if(process.argv.includes('--capacity')){capacityTrial();process.exit(0)}

const levels=[0,.05,.125,.25,.5,1]
const rounds=process.argv.includes('--stress')?12:24
const order=Array.from({length:N},(_,i)=>i)
for(let i=N-1;i>0;i--){
 const j=Math.floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]]
}
for(let i=0;i<N;i++){
 D[4*i]=1;B[4*i+3]=i%37===0?.5:i%2
 for(let k=0;k<7;k++)if(k!==1)S[k][i*widths[k]+widths[k]-1]=i+k
}
const bank=configs.map(alloc),parity=new Uint8Array(N)
let last=new Set()
const hist=[0,0,0],scatter=[]
for(let f=0;f<rounds*6;f++){
 const rate=levels[(f+Math.floor(f/6))%6]
 dynamic=Math.round(N*rate)
 ST.fill(1)
 for(let j=0;j<dynamic;j++){
  const i=order[(j+f*113)%N]
  ST[i]=2+(j%3)
  for(let k=0;k<3;k++)X[i*3+k]=f+i+k
  for(let k=0;k<4;k++)Q[i*4+k]=f-k-i
 }
 const slots=new Set(),count=Math.round(N*384/56000)
 const n=[1,8,64,128,192,384,32][f%7]
 for(let j=0;j<Math.min(n,count);j++){
  const l=Math.ceil(count/n),x=Math.floor(rand()*(N-l))
  for(let i=j;i<count;i+=n)slots.add(x+Math.floor(i/n))
 }
 if(process.argv.includes('--stress')&&f%8===2)for(let j=0;j<900;j++)slots.add(j*6)
 slots.add(N-1)
 const writes=[...new Set([...last,...slots])]
 for(const i of writes){
  parity[i]=(f&1)^(+!slots.has(i))
  B[i*4+3]=rand()<.025?.5:i%2
 }
 const sorted=writes.slice().sort((a,b)=>a-b)
 const segments=sorted.filter((x,j)=>!j||x>sorted[j-1]+1).length
 hist[segments>768?2:segments>384?1:0]++
 const initial=isolated?snap():null
 if(isolated){
  for(const i of writes){D[4*i]=+!slots.has(i);S[0][4*i]=f}
  plain(Bd,X,Q,ST,N,flags,liveBits,list)
  for(let j=0;j<8;j++){
   const i=(j*719+f*103+7)%N
   if(field!==6)Bd.at.iP.array[i*4+3]=f+0.25
   if(field!==4)Bd.tm.array[i]=f+3
  }
 }
 const expected=isolated?snap():null
 for(let k=0;k<bank.length;k++){
  if(isolated)restore(initial)
  const q=(Math.floor(f/6)+(reverse?bank.length-1-k:k))%bank.length
  const [limit,mode]=configs[q]
  assert.equal(runStep(bank[q],limit,mode,writes,parity,f),Math.min(limit+1,segments))
  if(isolated)for(let k=0;k<7;k++)assert(Buffer.from(S[k].buffer).equals(Buffer.from(expected[k].buffer)))
 }
 const before=performance.now()
 plain(Bd,X,Q,ST,N,flags,liveBits,list)
 scatter.push([rate,Math.round((performance.now()-before)*1000)])
 const cnt=reference()
 for(let q=0;q<bank.length;q++){
  try{check(bank[q],cnt)}catch(e){
   if(!fault||q!==2||f!==1||e.message!=='mismatch attribute '+(field||4))throw e
   console.log('negative control: stale iP/iT detected',f,q,e.message.slice(0,120))
   process.exit(0)
  }
  bank[q].rows.at(-1).push(rate)
 }
 last=slots
}
if(isolated){
 console.log('isolated identical sources, stable IDs and seven attributes',N,rounds*6*bank.length,hist)
 process.exit(0)
}
console.log("scatter",JSON.stringify(scatter))
assert(!fault)
for(let q=0;q<bank.length;q++){
 const rows=bank[q].rows
 console.log('raw',N,configs[q][1],JSON.stringify(rows))
 for(const rate of levels){
  const x=rows.slice(24).filter(r=>r[6]===rate).map(r=>r[0]).sort((a,b)=>a-b)
  console.log('us',N,configs[q][1],rate,x.length,x[x.length>>1],x[Math.ceil(.95*x.length)-1])
 }
}
console.log('checked',N,rounds*6*bank.length,hist)


}else if(process.argv.includes('--isolated')){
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
const N=Number(process.argv[4]||56000), widths=[4,4,4,4,4,4,1]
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

const cap=2*Math.ceil(N*9/16)
const bits=new Uint32Array(Math.ceil(N/32))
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

assert([6000,15000,56000].includes(N))
const configs=[[768,-2],[768,-3],[768,-4],[768,-5]]
let dynamic=0
const ST=new Uint8Array(N), X=new Float32Array(N*3), Q=new Float32Array(N*4)
const Bd={at:{iP:{array:new Float32Array(S[4].buffer)},iQ:{array:new Float32Array(S[5].buffer)}},tm:{array:new Float32Array(S[6].buffer)}}
const liveBits=new Uint32Array(Math.ceil(N/32)),list=new Uint16Array(N)
const body=src.split('\n').slice(2905,2919).join('\n')
assert(body.includes('R[a + 3] = Q[a + 3]'))
function compile(note){
 return Function('Bd','X','Q','ST','used','flags','liveBits','list',
  'let len=0;'+body.replace('R[a + 3] = Q[a + 3];','R[a + 3] = Q[a + 3];'+note)+';return len')
}
const plain=compile("")
const mark=compile('flags[i]||=1;'), collect=compile('if(!flags[i]){flags[i]=1;list[len++]=i}'),
 word=compile('liveBits[i>>>5]|=1<<(i&31);')
const isolated=process.argv.includes('--isolated')
const fault=process.argv.includes('--fault')
const field=process.argv.includes('--only-t')?6:process.argv.includes('--only-p')?4:0
function snap(){return S.map(a=>a.slice())}
function restore(a){a.forEach((v,k)=>S[k].set(v))}
function update(mode,f){
 if(mode<=-4)liveBits.fill(0)
 const len=(mode<=-4?word:mode===-2?collect:mark)(Bd,X,Q,ST,N,flags,liveBits,list)
 let n=len
 for(let j=0;j<8;j++){
  const i=(j*719+f*103+7)%N
  if(field!==6)Bd.at.iP.array[i*4+3]=f+0.25
  if(field!==4)Bd.tm.array[i]=f+3
  if(mode<=-4){
   if(!fault)liveBits[i>>>5]|=1<<(i&31)
  }else if(!flags[i]){
   flags[i]=1
   if(mode===-2)list[n++]=i
  }
 }
 return n
}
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
  update(0,f)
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

const W=Math.ceil(N/32)
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}
function indexed(state,limit,mode,writes,parity,f){
 const threshold=1
 const {id,A,lastA,lastB}=state
 const begin=performance.now()
 flags.fill(0);bits.fill(0)
 for(let j=0;j<writes.length;j++){
  const i=writes[j]
  D[i*4]=(f+parity[i])&1
  flags[i]=2;S[0][4*i]=f
  bits[i>>>5]|=1<<(i&31)
 }
 const len=update(mode,f)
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
   if(mode<=-4){
    for(let w=0;w<W;w++){
     const members=mask[w]
     let x=members&liveBits[w]&~bits[w]
     while(x){
      const bit=x&-x
      const j=pre[w]+pop(members&(bit-1))
      if(mode===-4)motion[nd++]=j
      else{
       const i=w*32+31-Math.clz32(bit),x4=4*i,y4=4*j
       for(let k=4;k<6;k++){
        const u=S[k],v=A[k]
        v[y4]=u[x4];v[y4+1]=u[x4+1];v[y4+2]=u[x4+2];v[y4+3]=u[x4+3]
       }
       A[6][j]=S[6][i]
      }
      x&=x-1
     }
    }
   }else if(mode===-3){
    for(let j=base;j<next;j++)if(flags[id[j]]===1)motion[nd++]=j
   }else{
    for(let j=0;j<len;j++){
     const i=list[j]
     if(mask[i>>>5]&(1<<(i&31)))motion[nd++]=rank(mask,pre,i)
    }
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
 return threshold<0?indexed(state,limit,threshold,writes,parity,f):step(state,limit,threshold,writes,parity,f)
}
function check(state,cnt){
 const {lastA:a,lastB:b,A,id}=state
assert(a<=cap/2&&b<=cap);assert.deepEqual(cnt,[a,b-cap/2])
  for(let c=0;c<2;c++){
   const base=c*cap/2
   for(let j=0;j<cnt[c];j++)assert.equal(id[base+j],ids[c][j])
   widths.forEach((w,k)=>assert(Buffer.from(A[k].buffer,4*w*base,4*w*cnt[c]).equals(Buffer.from(ref[c][k].buffer,0,4*w*cnt[c])), 'mismatch attribute '+k))
  }
 
}

const levels=[0,.05,.125,.25,.5,1]
const rounds=process.argv.includes('--stress')?12:24
const order=Array.from({length:N},(_,i)=>i)
for(let i=N-1;i>0;i--){
 const j=Math.floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]]
}
for(let i=0;i<N;i++){
 D[4*i]=1;B[4*i+3]=i%37===0?.5:i%2
 for(let k=0;k<7;k++)if(k!==1)S[k][i*widths[k]+widths[k]-1]=i+k
}
const bank=configs.map(alloc),parity=new Uint8Array(N)
let last=new Set()
const hist=[0,0,0],scatter=[]
for(let f=0;f<rounds*6;f++){
 const rate=levels[(f+Math.floor(f/6))%6]
 dynamic=Math.round(N*rate)
 ST.fill(1)
 for(let j=0;j<dynamic;j++){
  const i=order[(j+f*113)%N]
  ST[i]=2+(j%3)
  for(let k=0;k<3;k++)X[i*3+k]=f+i+k
  for(let k=0;k<4;k++)Q[i*4+k]=f-k-i
 }
 const slots=new Set(),count=Math.round(N*384/56000)
 const n=[1,8,64,128,192,384,32][f%7]
 for(let j=0;j<Math.min(n,count);j++){
  const l=Math.ceil(count/n),x=Math.floor(rand()*(N-l))
  for(let i=j;i<count;i+=n)slots.add(x+Math.floor(i/n))
 }
 if(process.argv.includes('--stress')&&f%8===2)for(let j=0;j<900;j++)slots.add(j*6)
 slots.add(N-1)
 const writes=[...new Set([...last,...slots])]
 for(const i of writes){
  parity[i]=(f&1)^(+!slots.has(i))
  B[i*4+3]=rand()<.025?.5:i%2
 }
 const sorted=writes.slice().sort((a,b)=>a-b)
 const segments=sorted.filter((x,j)=>!j||x>sorted[j-1]+1).length
 hist[segments>768?2:segments>384?1:0]++
 const initial=isolated?snap():null
 if(isolated){
  for(const i of writes){D[4*i]=+!slots.has(i);S[0][4*i]=f}
  plain(Bd,X,Q,ST,N,flags,liveBits,list)
  for(let j=0;j<8;j++){
   const i=(j*719+f*103+7)%N
   if(field!==6)Bd.at.iP.array[i*4+3]=f+0.25
   if(field!==4)Bd.tm.array[i]=f+3
  }
 }
 const expected=isolated?snap():null
 for(let k=0;k<bank.length;k++){
  if(isolated)restore(initial)
  const q=(Math.floor(f/6)+(reverse?bank.length-1-k:k))%bank.length
  const [limit,mode]=configs[q]
  assert.equal(runStep(bank[q],limit,mode,writes,parity,f),Math.min(limit+1,segments))
  if(isolated)for(let k=0;k<7;k++)assert(Buffer.from(S[k].buffer).equals(Buffer.from(expected[k].buffer)))
 }
 const before=performance.now()
 plain(Bd,X,Q,ST,N,flags,liveBits,list)
 scatter.push([rate,Math.round((performance.now()-before)*1000)])
 const cnt=reference()
 for(let q=0;q<bank.length;q++){
  try{check(bank[q],cnt)}catch(e){
   if(!fault||q!==2||f!==1||e.message!=='mismatch attribute '+(field||4))throw e
   console.log('negative control: stale iP/iT detected',f,q,e.message.slice(0,120))
   process.exit(0)
  }
  bank[q].rows.at(-1).push(rate)
 }
 last=slots
}
if(isolated){
 console.log('isolated identical sources, stable IDs and seven attributes',N,rounds*6*bank.length,hist)
 process.exit(0)
}
console.log("scatter",JSON.stringify(scatter))
assert(!fault)
for(let q=0;q<bank.length;q++){
 const rows=bank[q].rows
 console.log('raw',N,configs[q][1],JSON.stringify(rows))
 for(const rate of levels){
  const x=rows.slice(24).filter(r=>r[6]===rate).map(r=>r[0]).sort((a,b)=>a-b)
  console.log('us',N,configs[q][1],rate,x.length,x[x.length>>1],x[Math.ceil(.95*x.length)-1])
 }
}
console.log('checked',N,rounds*6*bank.length,hist)


}else if(process.argv.includes('--fused')){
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
const N=Number(process.argv[4]||56000), widths=[4,4,4,4,4,4,1]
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

const cap=2*Math.ceil(N*9/16)
const bits=new Uint32Array(Math.ceil(N/32))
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

assert([6000,15000,56000].includes(N))
const configs=[[768,-2],[768,-3],[768,-4],[768,-5]]
let dynamic=0
const ST=new Uint8Array(N), X=new Float32Array(N*3), Q=new Float32Array(N*4)
const Bd={at:{iP:{array:new Float32Array(S[4].buffer)},iQ:{array:new Float32Array(S[5].buffer)}},tm:{array:new Float32Array(S[6].buffer)}}
const liveBits=new Uint32Array(Math.ceil(N/32)),list=new Uint16Array(N)
const body=src.split('\n').slice(2905,2919).join('\n')
assert(body.includes('R[a + 3] = Q[a + 3]'))
function compile(note){
 return Function('Bd','X','Q','ST','used','flags','liveBits','list',
  'let len=0;'+body.replace('R[a + 3] = Q[a + 3];','R[a + 3] = Q[a + 3];'+note)+';return len')
}
const plain=compile("")
const mark=compile('flags[i]||=1;'), collect=compile('if(!flags[i]){flags[i]=1;list[len++]=i}'),
 word=compile('liveBits[i>>>5]|=1<<(i&31);')
const fault=process.argv.includes('--fault')
function update(mode,f){
 if(mode<=-4)liveBits.fill(0)
 const len=(mode<=-4?word:mode===-2?collect:mark)(Bd,X,Q,ST,N,flags,liveBits,list)
 let n=len
 for(let j=0;j<8;j++){
  const i=(j*719+f*103+7)%N
  Bd.at.iP.array[i*4+3]=f+0.25
  Bd.tm.array[i]=f+3
  if(mode<=-4){
   if(!fault)liveBits[i>>>5]|=1<<(i&31)
  }else if(!flags[i]){
   flags[i]=1
   if(mode===-2)list[n++]=i
  }
 }
 return n
}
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
  update(0,f)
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

const W=Math.ceil(N/32)
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}
function indexed(state,limit,mode,writes,parity,f){
 const threshold=1
 const {id,A,lastA,lastB}=state
 const begin=performance.now()
 flags.fill(0);bits.fill(0)
 for(let j=0;j<writes.length;j++){
  const i=writes[j]
  D[i*4]=(f+parity[i])&1
  flags[i]=2;S[0][4*i]=f
  bits[i>>>5]|=1<<(i&31)
 }
 const len=update(mode,f)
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
   if(mode<=-4){
    for(let w=0;w<W;w++){
     const members=mask[w]
     let x=members&liveBits[w]&~bits[w]
     while(x){
      const bit=x&-x
      const j=pre[w]+pop(members&(bit-1))
      if(mode===-4)motion[nd++]=j
      else{
       const i=w*32+31-Math.clz32(bit),x4=4*i,y4=4*j
       for(let k=4;k<6;k++){
        const u=S[k],v=A[k]
        v[y4]=u[x4];v[y4+1]=u[x4+1];v[y4+2]=u[x4+2];v[y4+3]=u[x4+3]
       }
       A[6][j]=S[6][i]
      }
      x&=x-1
     }
    }
   }else if(mode===-3){
    for(let j=base;j<next;j++)if(flags[id[j]]===1)motion[nd++]=j
   }else{
    for(let j=0;j<len;j++){
     const i=list[j]
     if(mask[i>>>5]&(1<<(i&31)))motion[nd++]=rank(mask,pre,i)
    }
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
 return threshold<0?indexed(state,limit,threshold,writes,parity,f):step(state,limit,threshold,writes,parity,f)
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

const levels=[0,.05,.125,.25,.5,1]
const rounds=process.argv.includes('--stress')?12:24
const order=Array.from({length:N},(_,i)=>i)
for(let i=N-1;i>0;i--){
 const j=Math.floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]]
}
for(let i=0;i<N;i++){
 D[4*i]=1;B[4*i+3]=i%37===0?.5:i%2
 for(let k=0;k<7;k++)if(k!==1)S[k][i*widths[k]+widths[k]-1]=i+k
}
const bank=configs.map(alloc),parity=new Uint8Array(N)
let last=new Set()
const hist=[0,0,0],scatter=[]
for(let f=0;f<rounds*6;f++){
 const rate=levels[(f+Math.floor(f/6))%6]
 dynamic=Math.round(N*rate)
 ST.fill(1)
 for(let j=0;j<dynamic;j++){
  const i=order[(j+f*113)%N]
  ST[i]=2+(j%3)
  for(let k=0;k<3;k++)X[i*3+k]=f+i+k
  for(let k=0;k<4;k++)Q[i*4+k]=f-k-i
 }
 const slots=new Set(),count=Math.round(N*384/56000)
 const n=[1,8,64,128,192,384,32][f%7]
 for(let j=0;j<Math.min(n,count);j++){
  const l=Math.ceil(count/n),x=Math.floor(rand()*(N-l))
  for(let i=j;i<count;i+=n)slots.add(x+Math.floor(i/n))
 }
 if(process.argv.includes('--stress')&&f%8===2)for(let j=0;j<900;j++)slots.add(j*6)
 slots.add(N-1)
 const writes=[...new Set([...last,...slots])]
 for(const i of writes){
  parity[i]=(f&1)^(+!slots.has(i))
  B[i*4+3]=rand()<.025?.5:i%2
 }
 const sorted=writes.slice().sort((a,b)=>a-b)
 const segments=sorted.filter((x,j)=>!j||x>sorted[j-1]+1).length
 hist[segments>768?2:segments>384?1:0]++
 for(let k=0;k<bank.length;k++){
  const q=(Math.floor(f/6)+(reverse?bank.length-1-k:k))%bank.length
  const [limit,mode]=configs[q]
  assert.equal(runStep(bank[q],limit,mode,writes,parity,f),Math.min(limit+1,segments))
 }
 const before=performance.now()
 plain(Bd,X,Q,ST,N,flags,liveBits,list)
 scatter.push([rate,Math.round((performance.now()-before)*1000)])
 const cnt=reference()
 for(let q=0;q<bank.length;q++){
  try{check(bank[q],cnt)}catch(e){
   if(!fault||q!==3||f!==1)throw e
   console.log('negative control: stale iP/iT detected',f,q,e.message.slice(0,120))
   process.exit(0)
  }
  bank[q].rows.at(-1).push(rate)
 }
 last=slots
}
console.log("scatter",JSON.stringify(scatter))
assert(!fault)
for(let q=0;q<bank.length;q++){
 const rows=bank[q].rows
 console.log('raw',N,configs[q][1],JSON.stringify(rows))
 for(const rate of levels){
  const x=rows.slice(24).filter(r=>r[6]===rate).map(r=>r[0]).sort((a,b)=>a-b)
  console.log('us',N,configs[q][1],rate,x.length,x[x.length>>1],x[Math.ceil(.95*x.length)-1])
 }
}
console.log('checked',N,rounds*6*bank.length,hist)


}else{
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
const N=Number(process.argv[4]||56000), widths=[4,4,4,4,4,4,1]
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

const cap=2*Math.ceil(N*9/16)
const bits=new Uint32Array(Math.ceil(N/32))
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

assert([6000,15000,56000].includes(N))
const configs=[[384,32],[768,-2],[768,-3],[768,-4]]
let dynamic=0
const ST=new Uint8Array(N), X=new Float32Array(N*3), Q=new Float32Array(N*4)
const Bd={at:{iP:{array:new Float32Array(S[4].buffer)},iQ:{array:new Float32Array(S[5].buffer)}},tm:{array:new Float32Array(S[6].buffer)}}
const liveBits=new Uint32Array(Math.ceil(N/32)),list=new Uint16Array(N)
const body=src.split('\n').slice(2905,2919).join('\n')
assert(body.includes('R[a + 3] = Q[a + 3]'))
function compile(note){
 return Function('Bd','X','Q','ST','used','flags','liveBits','list',
  'let len=0;'+body.replace('R[a + 3] = Q[a + 3];','R[a + 3] = Q[a + 3];'+note)+';return len')
}
const mark=compile('flags[i]||=1;'), collect=compile('if(!flags[i]){flags[i]=1;list[len++]=i}'),
 word=compile('liveBits[i>>>5]|=1<<(i&31);')
const fault=process.argv.includes('--fault')
function update(mode,f){
 if(mode===-4)liveBits.fill(0)
 const len=(mode===-4?word:mode===-2?collect:mark)(Bd,X,Q,ST,N,flags,liveBits,list)
 let n=len
 for(let j=0;j<8;j++){
  const i=(j*719+f*103+7)%N
  Bd.at.iP.array[i*4+3]=f+0.25
  Bd.tm.array[i]=f+3
  if(mode===-4){
   if(!fault)liveBits[i>>>5]|=1<<(i&31)
  }else if(!flags[i]){
   flags[i]=1
   if(mode===-2)list[n++]=i
  }
 }
 return n
}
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
  update(0,f)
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

const W=Math.ceil(N/32)
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}
function indexed(state,limit,mode,writes,parity,f){
 const threshold=1
 const {id,A,lastA,lastB}=state
 const begin=performance.now()
 flags.fill(0);bits.fill(0)
 for(let j=0;j<writes.length;j++){
  const i=writes[j]
  D[i*4]=(f+parity[i])&1
  flags[i]=2;S[0][4*i]=f
  bits[i>>>5]|=1<<(i&31)
 }
 const len=update(mode,f)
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
   if(mode===-4){
    for(let w=0;w<W;w++){
     const members=mask[w]
     let x=members&liveBits[w]&~bits[w]
     while(x){
      const bit=x&-x
      motion[nd++]=pre[w]+pop(members&(bit-1))
      x&=x-1
     }
    }
   }else if(mode===-3){
    for(let j=base;j<next;j++)if(flags[id[j]]===1)motion[nd++]=j
   }else{
    for(let j=0;j<len;j++){
     const i=list[j]
     if(mask[i>>>5]&(1<<(i&31)))motion[nd++]=rank(mask,pre,i)
    }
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
 return threshold<0?indexed(state,limit,threshold,writes,parity,f):step(state,limit,threshold,writes,parity,f)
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

const levels=[0,.05,.125,.25,.5,1]
const rounds=process.argv.includes('--stress')?12:24
const order=Array.from({length:N},(_,i)=>i)
for(let i=N-1;i>0;i--){
 const j=Math.floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]]
}
for(let i=0;i<N;i++){
 D[4*i]=1;B[4*i+3]=i%37===0?.5:i%2
 for(let k=0;k<7;k++)if(k!==1)S[k][i*widths[k]+widths[k]-1]=i+k
}
const bank=configs.map(alloc),parity=new Uint8Array(N)
let last=new Set()
const hist=[0,0,0]
for(let f=0;f<rounds*6;f++){
 const rate=levels[(f+Math.floor(f/6))%6]
 dynamic=Math.round(N*rate)
 ST.fill(1)
 for(let j=0;j<dynamic;j++){
  const i=order[(j+f*113)%N]
  ST[i]=2+(j%3)
  for(let k=0;k<3;k++)X[i*3+k]=f+i+k
  for(let k=0;k<4;k++)Q[i*4+k]=f-k-i
 }
 const slots=new Set(),count=Math.round(N*384/56000)
 const n=[1,8,64,128,192,384,32][f%7]
 for(let j=0;j<Math.min(n,count);j++){
  const l=Math.ceil(count/n),x=Math.floor(rand()*(N-l))
  for(let i=j;i<count;i+=n)slots.add(x+Math.floor(i/n))
 }
 if(process.argv.includes('--stress')&&f%8===2)for(let j=0;j<900;j++)slots.add(j*6)
 slots.add(N-1)
 const writes=[...new Set([...last,...slots])]
 for(const i of writes){
  parity[i]=(f&1)^(+!slots.has(i))
  B[i*4+3]=rand()<.025?.5:i%2
 }
 const sorted=writes.slice().sort((a,b)=>a-b)
 const segments=sorted.filter((x,j)=>!j||x>sorted[j-1]+1).length
 hist[segments>768?2:segments>384?1:0]++
 for(let k=0;k<bank.length;k++){
  const q=(Math.floor(f/6)+(reverse?bank.length-1-k:k))%bank.length
  const [limit,mode]=configs[q]
  assert.equal(runStep(bank[q],limit,mode,writes,parity,f),Math.min(limit+1,segments))
 }
 const cnt=reference()
 for(let q=0;q<bank.length;q++){
  try{check(bank[q],cnt)}catch(e){
   if(!fault||q!==3||f!==1)throw e
   console.log('negative control: stale iP/iT detected',f,q,e.message.slice(0,120))
   process.exit(0)
  }
  bank[q].rows.at(-1).push(rate)
 }
 last=slots
}
assert(!fault)
for(let q=0;q<bank.length;q++){
 const rows=bank[q].rows
 console.log('raw',N,configs[q][1],JSON.stringify(rows))
 for(const rate of levels){
  const x=rows.slice(24).filter(r=>r[6]===rate).map(r=>r[0]).sort((a,b)=>a-b)
  console.log('us',N,configs[q][1],rate,x.length,x[x.length>>1],x[Math.ceil(.95*x.length)-1])
 }
}
console.log('checked',N,rounds*6*bank.length,hist)


}
function logs(){return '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'}
