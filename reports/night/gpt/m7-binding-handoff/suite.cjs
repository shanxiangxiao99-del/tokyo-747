/*
# 东京747 | Astra 12月28日交接与 08 时追加验证
主项 M7 碎件池，辅助 M4 提交成本，关联 M8 整组转换。供 Claude 主管审阅，Kevin 决定。未提交游戏修改，无画质或物理改动。
main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，TASKS.md blob 8af6d9152bc5e113df573bb3ee7ddde1e0b7f6d0。team-hub ec929bcc04dbb0851f1163bcb4ba92ff65c4ba39 的 team/QUEUE.md。历史截止 night-gpt b3b1a8ed84478fb682f03932652fa907e45bbb08。contact、joints、asm 已逐项读回，无需补录。24.39 基准 6911543675fadef390ff68943d7846e20da13eb7 与本轮 bldg.js 同 blob。依赖 game/bldg.js 43ae5d3b9acce51cd4fb8922a80be77d2f1d5513，game/three.min.js b478f5709ec3c218cb21d02422be410229e07c4e。Three 绑定实验以此 24.42 版本为准。

## 给 Claude 的五项建议
下面路径相对上述 night-gpt 历史的 reports/night/gpt/，本轮数据另列。全部是独立离线证据，按复现价值与实际采用风险预排。

1. M8 先防止只生成半栋楼。m8-group/README.md 的 144 组、720 个边界用例中，288 例容量不足仍已生成部分构件。三栋重叠楼实际需 88 槽，只有 87 槽时原楼均已隐藏。建议先按有效格预检并覆盖回调重入，容量不足的命中语义待 Claude 决定。样本不能推算发生率。
2. M7 和 M4 共同验证共享数组方案。分界变化时用类内排名合并脏区间，等长换视图。容量增长要重建几何，延迟上传要保留前面帧的变化。下文列出本轮证据和退化情形。
3. M7 中间空槽和稳定分段。m7-rest-trace/suite.cjs 第109帧 42366 槽含空槽 1230，其中 1228 在中间，仅缩尾无效。两类按源序压实，理论提交实例从 84732 到 41136。m7-page-shift/suite.cjs 实跑合成编辑段，8192 分段借用余量让搬移从 2403881 条降到 659534 条，但平均批数 2 到 12，三档正反序仅 3/6 组 P95 降低。保留超容回退。
4. M7 落定后只跳过逐位相同的姿态写。m7-rest-trace/suite.cjs 的 56000 槽编辑段，动态复制 71745696 降到 3443904 字节，原有搬移仍有 240388100 字节。与第 2 项涉及不同复制阶段，不相加。
5. 残骸 Wr.asm 连接索引，源于正式撞击优化任务，非新增 M 编号。asm/results.txt 的 250 张合成图各 20 次变化，5000 组质量及分组零差异。45、90 部件各六对强制重算均快。先确认翼根双接头断裂、重开后的连接维护和实际缓存未命中频率，避免无效常驻索引。

## 本轮 M7 辅 M4，Three r159 属性上传与重绑

- 复用上次 s 方案及固定种子建筑序列。原版 Bd.smash、open、stage、kill、settle 等片段配合合成几何与脚本姿态，按两类源序对照 ID 和七个属性原始字。iB.w 为 0.5 时属于两类。模拟正常空槽回收、超容回退、跨页随机编辑、首末页反复换类。回退页只核对 CPU 两路过滤，上传统计不含回退开销。
- 从锁定 Three.js 提取实际属性更新、绑定与实例上限代码。WebGL2 接口用内存替身接收字节。每种策略独立设备，页和两类在同设备交错，按实际绑定逐项核对活跃前缀。周期 1 为即时，4 为错开提交并强制首末帧，仅验证延迟可见时的正确性，不能当作降低更新频率的建议。
- 直接扩大已上传数组会抛错。换大属性但沿用已缓存上限的几何，请求 12 仍只提交 8。新几何可达 12。故仅在同型同长度时换视图，扩容释放旧状态并重建。此为原型接入风险，未认定主线已有此缺陷。
- view 用页分区等长视图，分界变即重建。relative 按 256 条取整独立暂存，按类内排名变更登记上传区间。refresh 在右类基址变化时整段刷新。tight 的视图不能跨页，slide 每页额外留 255 条。pool 用按属性连续分配的数组，视图的未绘制尾部可与下页重叠，活跃数据、写入范围和 instanceCount 不得越页。末页严格限制剩余容量，宁可重建。hybrid 只给末页独立暂存，pad384 则给整个池末尾增加 384 条空间。保留原有总容量检查。
- 56000 槽普通 132 帧，pool 对 relative 的 CPU 二次暂存写 145345800 降至 0 字节，模拟上传同为 145508100 字节、4020 次，创建 91 个缓冲。compaction 本身和 WebGL 传输仍存在。编辑段两种顺序的提交中位分别从 546 到 267、809 到 297 微秒。与原本也无暂存的 view 比，后者两轮为 268、280 微秒，普通场景没有稳定优势。高占用 fuzz 里 pool 模拟缓冲峰值 7654400 字节，tight 6400000，需权衡。
- 首页面临双归属反复换类的 240 帧，56000 槽 pool 比 slide 缓冲创建 1743 降至 77，模拟上传 139771432 降至 121101760 字节，另建 1666 个等长视图。普通、首部双归属、首部单归属三类各三档两种顺序，pool 对 relative 提交中位 18/18 较低，P95 为 14/18，最大值 11/18。slide 在单归属压力组中位 0/6 较快，不推荐每页固定补 255 条。
- 相同换类发生在末页，56000 槽 pool 仍创建 1757 个缓冲。hybrid 降到 84 个，但产生 98746936 字节二次暂存写。只给池尾加 384 条共 38400 字节，pool 同样降至 84 个，暂存写为 0，模拟上传与 hybrid 同为 102968536 字节。384 按本压力输入选取，非通用最优值，未量末页耗时。不能取消末端边界判断。
- 三档负例均抓到错误。仅记最后一帧变化会在帧 2 读到旧属性，右类只按全局地址变更登记在帧 1 或 2 失败，取消末页保护触发 RangeError。前序试跑 failure.txt 遗漏强制刷新已有缓冲的 needsUpdate，修正后按是否新建判定。bug 日志为末页对照首稿，局部 N 遮蔽总容量，导致 hybrid 全部暂存，已排除并以全局容量重跑，另核对未变策略计数。pilot 为早期试跑。汇总启动早于个别输出完成曾报文件缺失，所有输出齐备后重跑。
- 帧内计时只包住各页 present，含 Three CPU 工作和模拟内存写，不含压实、手工读回验证、GPU 排队或帧渲染。bench 计时单跑并对照验证轮全部区间统计，逐帧轮换顺序。微秒数组统计为上中位、最近秩 P95、最大值，普通取 [22,110)，压力取 [8,240)。云端计时波动明显。无浏览器或 4080 验收。下一步查真实换界分布、末页扩容、额外批次和 VAO 释放，核对阴影与主渲染两遍、重开和上下文恢复。仅建议保留原型对照。

## 复现及原始记录
在隔离的 24.42 根目录，S 指向本文件。Node v24.24.0，无需 npm。--logs 导出每份原始记录、summary.py 和 stats.log。解压独立包可直接在包目录运行 python3 summary.py 。总计 490004 次非空类页提交核对，76368 个策略帧，含各策略重复输入，不含计时轮、失败及试跑。汇总脚本已修正最初分组重置后漏加前两批的问题。此前 06 时段的 res 记录与本轮新增对照一并归档。

    S=reports/night/gpt/m7-binding-handoff/suite.cjs
    node "$S" --logs > /tmp/astra-binding-output.txt
    for n in 0 1 2; do
      for alg in '--prior' '--slide' ''; do
        for opt in '' '--stress' '--fuzz' '--swing' '--swing --plain'; do
          node "$S" game/bldg.js game/three.min.js "$n" $alg $opt
        done
      done
      for alg in '--slide' ''; do
        for dir in '' '--reverse'; do
          for opt in '' '--swing' '--swing --plain'; do
            node "$S" game/bldg.js game/three.min.js "$n" --bench $alg $dir $opt
          done
        done
      done
      for opt in '--prior --last' '--prior --swing --absolute' '--tail --swing' '--hybrid --swing' '--hybrid --swing --front' '--hybrid --fuzz' '--hybrid --swing --pad384'; do
        node "$S" game/bldg.js game/three.min.js "$n" $opt
      done
      node "$S" game/bldg.js game/three.min.js "$n" --tail --swing --unsafe || echo '预期 RangeError，核对输出'
    done

故障复现另用 --failed --swing --plain 与 --shadow --swing --pad384。--prior 是 res，--slide 是 slide，默认是 pool。bench 和 pbench 分别测 slide 和 pool。tail、hybrid、pad、unsafe、bug 依次为末页、混合、全池预留、故意越界和错误对照。--last 与 --absolute 打印 negative 表示捕获反例。total 各列是容量、策略、周期、起止帧（不含尾）、传输字节、调用数、创建数、指针设置数、帧末驻留字节最大值、截至该段末累计峰值、二次暂存写入字节、核对类页数、提交记录数、等长换视图次数（res 缺此列）、回退页帧、调分界页帧。raw 为逐帧同序指标。模拟字节不含驱动与对象开销。所有术语及参数仅用于独立实验。
*/
if(process.argv.includes('--logs')){require('node:fs').writeFileSync(1,require('node:zlib').gunzipSync(Buffer.from(logs(),'base64')));process.exit(0)}
if(process.argv.includes('--prior')){
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)

// Pin local Three and expose only the two internal functions used in this test.
const lib=fs.readFileSync(process.argv[3],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(lib)+'\0'+lib).digest('hex'),'b478f5709ec3c218cb21d02422be410229e07c4e')
const T={}
Function('module','exports',lib.replace('t.REVISION=', 't.attributesForTest=_r,t.bindingForTest=Tr,t.REVISION='))({exports:T},T)
assert.equal(T.REVISION,'159')
const clip=lib.match(/const t=void 0!==n\._maxInstanceCount\?n\._maxInstanceCount:1\/0,e=Math.min\(n.instanceCount,t\)/)[0]
const count=Function('n',clip+';return e')
const names=['iA','iB','iC','iD','iP','iQ','iT']
const attrs=Object.fromEntries(names.map((k,i)=>[k,{location:i,locationSize:1}]))
const prog={id:31,getAttributes:()=>attrs}
const noop=()=>{}
function device(){
 let active,vao,bytes=0,peak=0,calls=0,alloc=0,tx=0,ptr=0
 const gl={FLOAT:5126,INT:5124,UNSIGNED_INT:5125,ARRAY_BUFFER:34962,MAX_VERTEX_ATTRIBS:34921,
  getParameter:()=>16,createVertexArray:()=>[],bindVertexArray(v){vao=v},deleteVertexArray:noop,
  enableVertexAttribArray:noop,disableVertexAttribArray:noop,vertexAttribDivisor:noop,
  createBuffer:()=>({}),bindBuffer(t,b){active=b},
  deleteBuffer(b){bytes-=b.data.byteLength;b.data=null},
  bufferData(t,v){active.data=new Uint8Array(v.byteLength);active.data.set(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))
    bytes+=v.byteLength;peak=Math.max(peak,bytes);alloc++;tx+=v.byteLength;calls++},
  bufferSubData(t,off,v,start=0,len=0){
    const n=(len||v.length-start)*4
    active.data.set(new Uint8Array(v.buffer,v.byteOffset+start*4,n),off)
    tx+=n;calls++
  },
  vertexAttribPointer(i,size,type,norm,stride,offset){
   assert(type===5126&&stride===size*4&&offset===0)
   vao[i]=active;ptr++
  }}
 const cap={isWebGL2:true},a=T.attributesForTest(gl,cap),b=T.bindingForTest(gl,{},a,cap)
 function draw(g,n){
   for(const x of Object.values(g.attributes))a.update(x,gl.ARRAY_BUFFER)
   g.instanceCount=n
   b.setup({}, {},prog,g,null)
   return count(g)
 }
 function drop(g){
  b.releaseStatesOfGeometry(g)
  for(const x of Object.values(g.attributes))a.remove(x)
 }
 return {draw,drop,read:k=>vao[k].data,stats:()=>[tx,calls,alloc,ptr,bytes,peak]}
}
function testCaps(){
 const dev=device(),g=new T.InstancedBufferGeometry()
 const make=n=>new T.InstancedBufferAttribute(new Float32Array(n*4),4)
 g.setAttribute('iA',make(8))
 assert.equal(dev.draw(g,8),8)
 const old=g.attributes.iA
 old.array=new Float32Array(12*4);old.needsUpdate=true
 assert.throws(()=>dev.draw(g,12),e=>{console.log('resize',e.message);return /Resizing/.test(e.message)})
 dev.drop(g);g.setAttribute('iA',make(12))
 const n=dev.draw(g,12);console.log('replaced attribute without resetting geometry cap',n,'requested',12);assert.equal(n,8)
 dev.drop(g)
 const fresh=new T.InstancedBufferGeometry()
 fresh.setAttribute('iA',make(12))
 assert.equal(dev.draw(fresh,12),12);dev.drop(fresh);assert.equal(dev.stats()[4],0)
 console.log('fresh geometry',12)
}
testCaps()

const level=Number(process.argv[4]??2)
assert([0,1,2].includes(level))
const N=[6000,15000,56000][level],reverse=process.argv.includes('--reverse')
const stress=process.argv.includes('--stress'),bad=process.argv.includes('--bad'),bounded=true
const plain=process.argv.includes('--plain')
const fuzz=process.argv.includes('--fuzz')
const shift=process.argv.includes('--shift'),wrong=process.argv.includes('--wrong')
const swing=process.argv.includes('--swing')
const mode='guard'
const widths=[4,4,4,4,4,4,1]
const array=()=>widths.map(w=>new Uint32Array(N*w))
const S=array(),B=new Float32Array(S[1].buffer),D=new Float32Array(S[3].buffer)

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

const bits=new Uint32Array(Math.ceil(N/32))
const liveBits=new Uint32Array(bits.length)
const starts=new Int32Array(769),ends=new Int32Array(769),plan=new Int32Array(3*769),full=new Int32Array(2*Math.ceil(N*9/16)+128)
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}


function page(off,N,adaptive,pad){
 const S2=S.map((a,k)=>a.subarray(off*widths[k],(off+N)*widths[k]))
 const b=new Float32Array(S2[1].buffer,S2[1].byteOffset,N*4),d=new Float32Array(S2[3].buffer,S2[3].byteOffset,N*4)
 const W=Math.ceil(N/32),struct=bits.subarray(off>>>5,(off>>>5)+W),motion=liveBits.subarray(off>>>5,(off>>>5)+W)
 return kernel(off,N,adaptive,pad,S2,b,d,struct,motion,W)
}
function kernel(off,N,adaptive,pad,S,B,D,bits,liveBits,W){
const cap=2*(Math.ceil(N*9/16)+pad)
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

function alloc(){
 return {mask:[new Uint32Array(W),new Uint32Array(W)],pre:[new Uint16Array(W+1),new Uint16Array(W+1)],lastA:0,lastB:cap/2,id:new Int32Array(cap).fill(-1),
   A:widths.map(w=>new Uint32Array(cap*w)),rows:[]}
}
const state=alloc()
state.split=cap/2
let bypass=false
const localLo=[0,0],localHi=[0,0],onlyLo=[0,0],onlyHi=[0,0]
const staticLo=[0,0],staticHi=[0,0],dynLo=[0,0],dynHi=[0,0]
const mirror=widths.map(w=>new Uint32Array(cap*w).fill(0xdeadbeef))
function step(f,row){
 const limit=768,events=ranges(starts,ends,limit)
 let rebuild=!f||events>limit||bypass
 let a=0,b=0
 // Exact capacity preflight, no movement until both counts are known.
 if(rebuild){
  for(let i=0;i<N;i++)if(D[4*i]>0){
   const w=B[4*i+3]
   if(!(w<.5))a++
   if(!(w>.5))b++
  }
 }else{
  a=state.lastA;b=state.lastB-state.split
  for(let j=0;j<events;j++)for(let i=starts[j];i<ends[j];i++){
   const k=i>>>5,bit=1<<(i&31)
   if(state.mask[0][k]&bit)a--
   if(state.mask[1][k]&bit)b--
   if(D[i*4]>0){
    const w=B[i*4+3]
    if(!(w<.5))a++
    if(!(w>.5))b++
   }
  }
 }
 const prev=state.split
 if(a>state.split||b>cap-state.split){
  if(!adaptive||a+b>cap){
   bypass=true;row[9]++
   row[5]+=2;row[6]+=2*N;row[7]+=100*N;row[8]+=7
   return
  }
  state.split=a+((cap-a-b)>>>1)
  row[10]++;if(adaptive!==2)rebuild=true
 }
 if(bypass){row[11]++;if(bad&&off===0&&N===unit&&!adaptive&&f===4)rebuild=false}
 bypass=false
 if(rebuild){state.lastA=0;state.lastB=state.split;row[12]++}
 const {id,A,lastA,lastB}=state
 let nf=0,nd=0,moved=0,slides=0
 // Move the right class out of the way before the left class grows.
 for(let turn=0;turn<2;turn++){
  const c=!wrong&&state.split>prev?1-turn:turn
  const mask=state.mask[c],pre=state.pre[c],base=c?state.split:0,end=c?lastB:lastA
  const stop=c?cap:state.split
  let ll=cap,lh=0
  let lo=cap,hi=0,loD=cap,hiD=0
  function active(i){
   const v=B[i*4+3]
   return D[i*4]>0&&!(c?v>.5:v<.5)
  }
  if(rebuild){
   mask.fill(0)
   for(let i=0;i<N;i++)if(active(i))mask[i>>>5]|=1<<(i&31)
  }else if(events){
   let m=0,last=c?prev:0,d=base-last
   // Compute all old ranks before mutating either membership or prefix.
   for(let p=0;p<=events;p++){
    const l=p<events?starts[p]:N,x=rank(mask,pre,l)
    // A class-local destination changes when its local rank changes,
    // even if its absolute index did not move in the shared CPU array.
    if(d!==(c?base-prev:0)&&x>last){ll=Math.min(ll,last+d);lh=Math.max(lh,x+d)}
    if(d&&x>last){plan[m++]=last;plan[m++]=x;plan[m++]=d}
    if(p<events){
     last=rank(mask,pre,ends[p])
     d-=last-x
     for(let i=l;i<ends[p];i++)if(active(i))d++
    }
   }
   assert(end+d<=stop)
   function slide(l,r,d){
    lo=Math.min(lo,l+d);hi=Math.max(hi,r+d)
    id.copyWithin(l+d,l,r)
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
  assert(next<=stop)
  if(rebuild){lo=base;hi=next}
  if(rebuild){
   let out=base
   for(let i=0;i<N;i++)if(active(i)){id[out]=i;full[nf++]=out++}
  }else{
   for(let p=0;p<events;p++){
    let out=rank(mask,pre,starts[p])
    ll=Math.min(ll,out);lo=Math.min(lo,out)
    for(let i=starts[p];i<ends[p];i++)if(active(i)){id[out]=i;full[nf++]=out++}
    lh=Math.max(lh,out);hi=Math.max(hi,out)
   }
    for(let w=0;w<W;w++){
     const members=mask[w]
     let x=members&liveBits[w]&~bits[w]
     while(x){
      const bit=x&-x
      const j=pre[w]+pop(members&(bit-1))
      loD=Math.min(loD,j);hiD=Math.max(hiD,j+1)
      nd++
       const i=w*32+31-Math.clz32(bit),x4=4*i,y4=4*j
       for(let k=4;k<6;k++){
        const u=S[k],v=A[k]
        v[y4]=u[x4];v[y4+1]=u[x4+1];v[y4+2]=u[x4+2];v[y4+3]=u[x4+3]
       }
       A[6][j]=S[6][i]
      x&=x-1
     }
    }
  }
  id.fill(-1,next,end)
  if(c)state.lastB=next;else state.lastA=next

  localLo[c]=rebuild?base:ll;localHi[c]=rebuild?next:lh
  onlyLo[c]=loD;onlyHi[c]=hiD
  staticLo[c]=lo;staticHi[c]=hi
  dynLo[c]=Math.min(lo,loD);dynHi[c]=Math.max(hi,hiD)
  if(next>base){row[5]++;row[6]+=next-base}
  if(hi>lo){row[7]+=(hi-lo)*64;row[8]+=4}
  if(dynHi[c]>dynLo[c]){row[7]+=(dynHi[c]-dynLo[c])*36;row[8]+=3}
 }
 assert(nf<=cap&&nd<=cap)
 copy(full,nf,0)
 row[1]+=nf;row[2]+=nd;row[3]+=moved;row[4]+=slides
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
// Mirror only modeled dirty intervals. Raw bypass uses both shader filters.
function verify(c,pos){
 const {id,A,split,lastA,lastB}=state
 if(bypass){
  for(let i=0;i<N;i++){
   if(D[i*4]<=0||(c?B[i*4+3]>.5:B[i*4+3]<.5))continue
   assert.equal(ids[c][pos],off+i)
   for(let k=0;k<7;k++){
    const w=widths[k]
    for(let j=0;j<w;j++)assert.equal(S[k][w*i+j],ref[c][k][w*pos+j])
   }
   pos++
  }
  return pos
 }
 const base=c?split:0,end=c?lastB:lastA
 for(let j=base;j<end;j++)assert.equal(off+id[j],ids[c][pos+j-base])
 for(let k=0;k<7;k++){
  const w=widths[k],lo=k<4?staticLo[c]:dynLo[c],hi=k<4?staticHi[c]:dynHi[c]
  if(lo<hi){
   assert(lo>=base&&hi<=end)
   mirror[k].set(A[k].subarray(lo*w,hi*w),lo*w)
  }
  const want=Buffer.from(ref[c][k].buffer,pos*w*4,(end-base)*w*4)
  for(const arr of [A,mirror])assert(Buffer.from(arr[k].buffer,base*w*4,(end-base)*w*4).equals(want),'attribute '+k)
 }
 return pos+end-base
}
// Two independent devices per strategy and cadence would hide VAO state errors.
// Instead all pages and both classes of one policy share one device.
function receiver(dev,policy,c,period){
 let g=null,base0=-1,size=0,draws=0
 let minS=N,maxS=0,minD=N,maxD=0,force=true
 function skip(){force=true}
 function dispose(){if(g)dev.drop(g);g=null}
 function present(f,totals){
  if(bypass){skip();return}
  const base=c?state.split:0,len=(c?state.lastB:state.lastA)-base
  const extent=c?cap-state.split:state.split
  const change=base0!==base
  const exact=policy==='view'
  if(policy==='last'){minS=N;maxS=0;minD=N;maxD=0}
  if(policy==='refresh'&&change)force=true
  const rel=policy!=='absolute'&&policy!=='view'
  const l=(rel?localLo[c]:staticLo[c])-base,h=(rel?localHi[c]:staticHi[c])-base
  if(h>l){
   minS=Math.min(minS,l);maxS=Math.max(maxS,h)
   minD=Math.min(minD,l);maxD=Math.max(maxD,h)
  }
  if(onlyHi[c]>onlyLo[c]){
   minD=Math.min(minD,onlyLo[c]-base);maxD=Math.max(maxD,onlyHi[c]-base)
  }
  if(f!==0&&f!==rounds-1&&(f+c+off/unit)%period!==0)return
  if(!len)return
  const fresh=!g||(exact?(change||size!==extent):len>size)
  if(fresh){
   dispose()
   size=exact?extent:Math.min(N,Math.ceil(len/256)*256)
   g=new T.InstancedBufferGeometry()
   for(let k=0;k<7;k++){
    const w=widths[k]
    const v=exact?new Float32Array(state.A[k].buffer,base*4*w,size*w):new Float32Array(size*w)
    const a=new T.InstancedBufferAttribute(v,w).setUsage(T.DynamicDrawUsage)
    a.words=new Uint32Array(v.buffer,v.byteOffset,v.length)
    g.setAttribute(names[k],a)
   }
   force=true
  }
  if(force){minS=minD=0;maxS=maxD=len}
  for(let k=0;k<7;k++){
   const lo=k<4?minS:minD,hi=Math.min(len,k<4?maxS:maxD)
   if(hi<=lo)continue
   const w=widths[k],a=g.attributes[names[k]]
   if(!exact){
    a.words.set(state.A[k].subarray((lo+base)*w,(hi+base)*w),lo*w)
    totals[0]+=(hi-lo)*w*4
   }
   if(!fresh){
    a._updateRange.offset=lo*w;a._updateRange.count=(hi-lo)*w
    a.needsUpdate=true
   }
  }
  assert.equal(dev.draw(g,len),len)
  for(let k=0;k<7;k++){
   const w=widths[k],n=len*w*4
   const got=Buffer.from(dev.read(k).buffer,0,n)
   const want=Buffer.from(state.A[k].buffer,base*w*4,n)
   if(!got.equals(want)){
    if(policy==='absolute'||policy==='last'){
     console.log('negative',policy,'frame',f,'page',off,'class',c,'attribute',names[k],'oldBase',base0,'newBase',base)
     process.exit(0)
    }
    throw Error(JSON.stringify({policy,f,off,c,k,base,base0,len,minS,maxS,minD,maxD}))
   }
  }
  totals[1]++
  totals[2]+=len
  minS=minD=N;maxS=maxD=0;force=false;base0=base
 }
 return {present,dispose}
}
return {step,verify,receiver}
}

// Source-only replay. No renderer or external dependencies.
const L=src.split('\n'),part=(i,j)=>L.slice(i-1,j).join('\n')
const declare=[[3,98],[243,354],[411,615],[646,659],[721,851],[902,962],[978,996],[1056,1060],[1243,1251],[2388,2388],[2414,2438],[2754,2754]].map(x=>part(...x)).join('\n')
let init=declare.replace('used = Math.max(used, n + 1);','$& fullMark(n);')
 .replace('Bd.at.iD.array[n * 4] = 0;', '$& fullMark(n);')
 .replace('Bd.tm.array[n] = t;', '$& changed(n);')
 .replace('A[k * 4 + 3] = 2;', '$& changed(k);')
if(mode==='event')init=init.replaceAll('ST[n] = 3;', '$& changed(n);')
let scatter=part(2885,2926)
let note=mode==='raw'?'':mode==='all'?'changed(i);':'if(ST[i]!==3)changed(i);'
if(mode==='guard')note='changed(i);'
if(mode==='guard')scatter=scatter.replace('P[a] = X[b];',`
 if(ST[i]===3&&p[a]===x[b]&&p[a+1]===x[b+1]&&p[a+2]===x[b+2]&&
 r[a]===q[a]&&r[a+1]===q[a+1]&&r[a+2]===q[a+2]&&r[a+3]===q[a+3])continue;
 P[a] = X[b];`)
scatter=scatter.replace('R[a + 3] = Q[a + 3];','$& '+note)
const source=init+`
 const x=new Uint32Array(X.buffer),q=new Uint32Array(Q.buffer),p=S[4],r=S[5]
 const att=i=>({array:new Float32Array(S[i].buffer),_updateRange:{}})
 Bd.at=Object.fromEntries(['iA','iB','iC','iD','iP','iQ'].map((k,j)=>[k,att(j)]))
 Bd.tm=att(6);Bd.tm.array.fill(-1e4);Bd.m=[{geometry:{}},{geometry:{}}]
 Bd.where=()=>null;Bd.lamps=()=>{}
 return {Bd,X,Q,ST,TY,act,loosen,kill,settle,mid,queueCrack,unqueueCrack,draw(){${scatter}},size(){return used}}
}`
let seed=347
const math=Object.create(Math)
math.random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32
const G={level,t:0,cam:{position:{x:0,y:10,z:0}}}
const V3=()=>({set(x,y,z){Object.assign(this,{x,y,z});return this}})
function hashI(i,j,k=0){
 let n=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(k|0,974634777)
 n=Math.imul(n^(n>>>13),1274126177)
 n=Math.imul(n^(n>>>15),2246822519)
 return ((n^(n>>>16))>>>0)/4294967296
}
const nop=()=>{}
const env={G,GY:4,HX:-8192,HS:16384,City:{shaders:{},grid:[],forget:nop,mark:nop},Rf:{drop:nop},
 Sh:{k:{}},Of:{room:()=>[]},Gd:{on:false},V3,hashI,Math:math,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),mix:(a,b,t)=>a+(b-a)*t,
 S,fullMark(i){bits[i>>>5]|=1<<(i&31)},changed(i){liveBits[i>>>5]|=1<<(i&31)}}
const sim=Function(...Object.keys(env),source)(...Object.values(env))
const {Bd,X,Q,ST,TY,act,mid,loosen,kill,settle}=sim
const jobs=[],standing=[]
function build(){
 let counts=[0,0]
 for(let k=0;Math.min(...counts)<N*.115;k++){
  const h=+(counts[1]<counts[0]),side=h?16:26
  const r={A:new Float32Array([k%12*26,Math.floor(k/12)*26,side,side]),B:new Float32Array([h?8.7:30,.25,.381,h?0:1]),Y:[4]}
  const T=Bd.smash([0,0,0,0,0,0,0,r,0],{y:8})
  assert(T&&T.left===T.cs.length);counts[h]+=T.left
  for(let i=0;i<T.cs.length;i++)jobs.push([T,i])
  assert(k<1000)
 }
 for(let j=jobs.length-1;j>0;j--){
  const k=Math.floor(math.random()*(j+1));[jobs[k],jobs[j]]=[jobs[j],jobs[k]]
 }
}
build()
let ix=0,waiting=[],flight=[],rest=[],opens=0,holes=0
function expand(){
 const [T,c]=jobs[ix++]
 if(!Bd.open(T,c))return
 const E=T.el.get(c)
 opens++
 for(const n of E.e)standing.push(n)
}
function advance(f){
 G.t=f/60
 if(!f)while(sim.size()<N*.72&&ix<jobs.length)expand()
 if(f===1){
  // Trigger the real wall/column edits and internal holes after expansion.
  for(const T of Bd.L){
   const p=mid(T,Math.floor(T.cs.length/2),V3())
   Bd.stage(T,p,3,{x:p.x+5,z:p.z})
  }
  const unique=[...new Set(standing)].filter(n=>ST[n]===1)
  for(let j=0;j<unique.length;j++){
   const n=unique[j]
   if(j%4===0)continue
   waiting.push(n)
  }
 }
 if(f>=1&&f<=16){
  const quota=bounded?Math.ceil(waiting.length/(17-f)):waiting.length
  for(let i=0;i<quota;i++){const n=waiting.pop();loosen(n,1,-1,0,1);flight.push(n)}
 }
 if(f>=2&&f<=21){
  const count=Math.ceil(flight.length/(bounded?Math.min(3,22-f):22-f))
  for(let j=0;j<count;j++){
   const n=flight.pop()
   X[n*3+1]=4.5
   if(j%9===0)sim.queueCrack(n)
   settle(n);rest.push(n)
   sim.unqueueCrack(n)
  }
 }
 if(f>=22&&f<110){
  // Reuse freed holes through the real allocator.
  for(let j=0;j<Math.ceil(N/3500)&&rest.length;j++){
   const n=rest.pop();kill(n);holes++
  }
  if(f%4===0&&ix<jobs.length)expand()
  for(let j=0;j<Math.floor(N/300)&&rest.length;j++){
   const n=rest.pop();loosen(n,1,-1,0,1);flight.push(n)
  }
  while(flight.length>Math.floor(N/60)){
   const n=flight.shift();X[n*3]+=0.125;settle(n);rest.unshift(n)
  }
 }
 for(const n of flight){X[n*3]+=0.03125;Q[n*4+1]=f/256;Q[n*4+3]=Math.sqrt(1-(f/256)**2)}
 // Scripted pose stream with explicit refresh, no integration or act budget.
 act.length=0;Bd.fin=1;Bd.dirty=0
}
const layouts=[]
function layout(size,adaptive,pad=0){
 const pages=[]
 for(let i=0;i<N;i+=size)pages.push(page(i,Math.min(size,N-i),adaptive,pad))
 layouts.push({name:size+(adaptive===2?'s':adaptive?'a':'f')+(pad?'+'+pad:''),pages,rows:[]})
}
const unit=[1024,2048,8192][level]
layout(unit,2)
const negative=process.argv.includes('--absolute')?'absolute':process.argv.includes('--last')?'last':''
const policies=negative?[[negative,negative==='last'?4:1]]:[['view',1],['refresh',1],['relative',1],['view',4],['refresh',4],['relative',4]]
const trials=policies.map(([policy,period])=>{
 const dev=device(),totals=[0,0,0],rows=[]
 const clients=layouts[0].pages.flatMap(p=>[0,1].map(c=>p.receiver(dev,policy,c,period)))
 return {policy,period,dev,totals,clients,rows}
})
function check(o,cnt){
 for(let c=0;c<2;c++){
  let p=0
  for(const a of o.pages)p=a.verify(c,p)
  assert.equal(p,cnt[c])
 }
}
const times=[]
const rounds=swing?240:stress?16:132
function forced(f){
 // Page 0: nearly full, one over class quota, two over total, and back.
 const m=Math.ceil(unit*9/16)
 if([0,1,2,4,7,9,11,13].includes(f)){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[i*4+3]=i<([1,2,4].includes(f)?m+(f===2?3:1):unit/2)?1:0
   if(f===7||f===9||f===11){
    const dual=unit/8+(f===7?0:f===9?2:4)
    B[i*4+3]=i<dual?.5:(i-dual)%2
   }
   bits[i>>>5]|=1<<(i&31)
  }
 }
 if(f===3||f===10){
  S[4][7]^=777
  liveBits[0]|=2
 }
 if(f===4||f===13){
  // Recover exactly the previous layout without re-reporting unchanged slots 0 and 1.
  bits[0]&=~3
  for(let i=0;i<unit;i++)B[i*4+3]=i<unit/2?1:0
  if(f===13)for(let i=0;i<unit;i++)B[i*4+3]=i<unit/8?.5:(i-unit/8)%2
 }
}
// Oscillating class demand near the joint capacity, across the first page.
// Leave exactly 1/8 of page slots in both classes (Float32 rounding).
function oscillate(f){
 const dual=plain?0:unit>>>3,center=(unit+dual)>>>1
 if(f===0){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[4*i+3]=i<dual?.5+2**-27:i<center?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 const delta=(plain?unit/16:0)+[1,8,32,33,64][Math.floor(f/48)]
 const l=center-delta,r=center+delta
 for(let i=l;i<r;i++){
  B[4*i+3]=(f&1)?0:1
  bits[i>>>5]|=1<<(i&31)
 }
 // prevent carryover on transitions and keep inactive indices stationary
 if(!(f%48)){
  for(let i=center-unit/16-64;i<center+unit/16+64;i++){
   B[i*4+3]=i<center+delta?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 for(let j=0;j<16;j++){
  const i=(j*29+3)%(unit>>>3)
  S[4][i*4]=f+j
  liveBits[i>>>5]|=1<<(i&31)
 }
}
// High occupancy variation, includes class flips, holes, two-class records,
// word edges, source page boundaries and the final partial page.
function fuzzFrame(f){
 let z=(f+1)*747
 const rnd=()=> (z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296
 for(let base=0;base<N;base+=unit){
  const len=Math.min(unit,N-base),block=(f+(base/unit)*7)%61
  const n=block===0?len:block===18?Math.floor(len*.4):block===33?Math.floor(len*.25):9
  for(let k=0;k<n;k++){
   const i=base+(n===len?k:k<5?[0,31,32,len-2,len-1][k]:Math.floor(rnd()*len))
   D[4*i]=block===50||rnd()<.015?0:1
   B[4*i+3]=rnd()<(block<18?.04:block<33?.83:.003)?.5:+(rnd()<(block%6<3?.96:.03))
   S[0][4*i]=f*100000+i
   bits[i>>>5]|=1<<(i&31)
  }
  for(let k=0;k<20;k++){
   const i=base+Math.floor(rnd()*len)
   S[5][4*i]=i+f
   liveBits[i>>>5]|=1<<(i&31)
  }
 }
}
for(let f=0;f<rounds;f++){
 if((!stress&&!swing&&!fuzz)||f===0)advance(f)
 const s=performance.now()
 if((!stress&&!swing&&!fuzz)||!f)sim.draw()
 times.push(Math.round((performance.now()-s)*1000))
 if(fuzz)fuzzFrame(f);else if(swing)oscillate(f);else if(stress)forced(f)
 for(let j=0;j<layouts.length;j++){
  const o=layouts[(f+(reverse?layouts.length-1-j:j))%layouts.length]
  const row=Array(13).fill(0),t=performance.now()
  for(const a of o.pages)a.step(f,row)
  row[0]=Math.round((performance.now()-t)*1000)
  o.rows.push(row)
 }
 const cnt=reference()
 for(const o of layouts){
  check(o,cnt)
  for(const v of trials){
   const before=v.dev.stats(),t=v.totals.slice()
   for(const x of v.clients)x.present(f,v.totals)
   const end=v.dev.stats()
   v.rows.push([...end.map((n,i)=>i<4?n-before[i]:n),...v.totals.map((n,i)=>n-t[i]),o.rows.at(-1)[9],o.rows.at(-1)[10]])
  }
 }
 bits.fill(0);liveBits.fill(0)
}
assert(!negative)
for(const v of trials){
 const {rows,policy,period}=v
 console.log('raw',policy,period,JSON.stringify(rows))
 for(const [lo,hi] of [[0,rounds],...(swing?[[8,48],[200,240]]:stress?[]:[[22,110],[110,132]])]){
  const r=rows.slice(lo,hi)
  const stats=r.reduce((a,b)=>b.map((x,i)=>i===4||i===5?Math.max(a[i],x):a[i]+x),Array(11).fill(0))
  console.log('total',N,policy,period,lo,hi,...stats)
 }
 for(const x of v.clients)x.dispose()
 assert.equal(v.dev.stats()[4],0)
}
console.log('checked',N,rounds,trials.length)

}else if(process.argv.includes('--failed')){
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)

// Pin local Three and expose only the two internal functions used in this test.
const lib=fs.readFileSync(process.argv[3],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(lib)+'\0'+lib).digest('hex'),'b478f5709ec3c218cb21d02422be410229e07c4e')
const T={}
Function('module','exports',lib.replace('t.REVISION=', 't.attributesForTest=_r,t.bindingForTest=Tr,t.REVISION='))({exports:T},T)
assert.equal(T.REVISION,'159')
const clip=lib.match(/const t=void 0!==n\._maxInstanceCount\?n\._maxInstanceCount:1\/0,e=Math.min\(n.instanceCount,t\)/)[0]
const count=Function('n',clip+';return e')
const names=['iA','iB','iC','iD','iP','iQ','iT']
const attrs=Object.fromEntries(names.map((k,i)=>[k,{location:i,locationSize:1}]))
const prog={id:31,getAttributes:()=>attrs}
const noop=()=>{}
function device(){
 let active,vao,bytes=0,peak=0,calls=0,alloc=0,tx=0,ptr=0
 const gl={FLOAT:5126,INT:5124,UNSIGNED_INT:5125,ARRAY_BUFFER:34962,MAX_VERTEX_ATTRIBS:34921,
  getParameter:()=>16,createVertexArray:()=>[],bindVertexArray(v){vao=v},deleteVertexArray:noop,
  enableVertexAttribArray:noop,disableVertexAttribArray:noop,vertexAttribDivisor:noop,
  createBuffer:()=>({}),bindBuffer(t,b){active=b},
  deleteBuffer(b){bytes-=b.data.byteLength;b.data=null},
  bufferData(t,v){active.data=new Uint8Array(v.byteLength);active.data.set(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))
    bytes+=v.byteLength;peak=Math.max(peak,bytes);alloc++;tx+=v.byteLength;calls++},
  bufferSubData(t,off,v,start=0,len=0){
    const n=(len||v.length-start)*4
    active.data.set(new Uint8Array(v.buffer,v.byteOffset+start*4,n),off)
    tx+=n;calls++
  },
  vertexAttribPointer(i,size,type,norm,stride,offset){
   assert(type===5126&&stride===size*4&&offset===0)
   vao[i]=active;ptr++
  }}
 const cap={isWebGL2:true},a=T.attributesForTest(gl,cap),b=T.bindingForTest(gl,{},a,cap)
 function draw(g,n){
   for(const x of Object.values(g.attributes))a.update(x,gl.ARRAY_BUFFER)
   g.instanceCount=n
   b.setup({}, {},prog,g,null)
   return count(g)
 }
 function drop(g){
  b.releaseStatesOfGeometry(g)
  for(const x of Object.values(g.attributes))a.remove(x)
 }
 return {draw,drop,read:k=>vao[k].data,stats:()=>[tx,calls,alloc,ptr,bytes,peak]}
}
function testCaps(){
 const dev=device(),g=new T.InstancedBufferGeometry()
 const make=n=>new T.InstancedBufferAttribute(new Float32Array(n*4),4)
 g.setAttribute('iA',make(8))
 assert.equal(dev.draw(g,8),8)
 const old=g.attributes.iA
 old.array=new Float32Array(12*4);old.needsUpdate=true
 assert.throws(()=>dev.draw(g,12),e=>{console.log('resize',e.message);return /Resizing/.test(e.message)})
 dev.drop(g);g.setAttribute('iA',make(12))
 const n=dev.draw(g,12);console.log('replaced attribute without resetting geometry cap',n,'requested',12);assert.equal(n,8)
 dev.drop(g)
 const fresh=new T.InstancedBufferGeometry()
 fresh.setAttribute('iA',make(12))
 assert.equal(dev.draw(fresh,12),12);dev.drop(fresh);assert.equal(dev.stats()[4],0)
 console.log('fresh geometry',12)
}
testCaps()

const level=Number(process.argv[4]??2)
assert([0,1,2].includes(level))
const N=[6000,15000,56000][level],reverse=process.argv.includes('--reverse')
const stress=process.argv.includes('--stress'),bad=process.argv.includes('--bad'),bounded=true
const plain=process.argv.includes('--plain')
const fuzz=process.argv.includes('--fuzz')
const shift=process.argv.includes('--shift'),wrong=process.argv.includes('--wrong')
const swing=process.argv.includes('--swing')
const mode='guard'
const widths=[4,4,4,4,4,4,1]
const array=()=>widths.map(w=>new Uint32Array(N*w))
const S=array(),B=new Float32Array(S[1].buffer),D=new Float32Array(S[3].buffer)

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

const bits=new Uint32Array(Math.ceil(N/32))
const liveBits=new Uint32Array(bits.length)
const starts=new Int32Array(769),ends=new Int32Array(769),plan=new Int32Array(3*769),full=new Int32Array(2*Math.ceil(N*9/16)+128)
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}


function page(off,N,adaptive,pad){
 const S2=S.map((a,k)=>a.subarray(off*widths[k],(off+N)*widths[k]))
 const b=new Float32Array(S2[1].buffer,S2[1].byteOffset,N*4),d=new Float32Array(S2[3].buffer,S2[3].byteOffset,N*4)
 const W=Math.ceil(N/32),struct=bits.subarray(off>>>5,(off>>>5)+W),motion=liveBits.subarray(off>>>5,(off>>>5)+W)
 return kernel(off,N,adaptive,pad,S2,b,d,struct,motion,W)
}
function kernel(off,N,adaptive,pad,S,B,D,bits,liveBits,W){
const cap=2*(Math.ceil(N*9/16)+pad)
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

function alloc(){
 return {mask:[new Uint32Array(W),new Uint32Array(W)],pre:[new Uint16Array(W+1),new Uint16Array(W+1)],lastA:0,lastB:cap/2,id:new Int32Array(cap).fill(-1),
   A:widths.map(w=>new Uint32Array(cap*w)),rows:[]}
}
const state=alloc()
state.split=cap/2
let bypass=false
const localLo=[0,0],localHi=[0,0],onlyLo=[0,0],onlyHi=[0,0]
const staticLo=[0,0],staticHi=[0,0],dynLo=[0,0],dynHi=[0,0]
const mirror=widths.map(w=>new Uint32Array(cap*w).fill(0xdeadbeef))
function step(f,row){
 const limit=768,events=ranges(starts,ends,limit)
 let rebuild=!f||events>limit||bypass
 let a=0,b=0
 // Exact capacity preflight, no movement until both counts are known.
 if(rebuild){
  for(let i=0;i<N;i++)if(D[4*i]>0){
   const w=B[4*i+3]
   if(!(w<.5))a++
   if(!(w>.5))b++
  }
 }else{
  a=state.lastA;b=state.lastB-state.split
  for(let j=0;j<events;j++)for(let i=starts[j];i<ends[j];i++){
   const k=i>>>5,bit=1<<(i&31)
   if(state.mask[0][k]&bit)a--
   if(state.mask[1][k]&bit)b--
   if(D[i*4]>0){
    const w=B[i*4+3]
    if(!(w<.5))a++
    if(!(w>.5))b++
   }
  }
 }
 const prev=state.split
 if(a>state.split||b>cap-state.split){
  if(!adaptive||a+b>cap){
   bypass=true;row[9]++
   row[5]+=2;row[6]+=2*N;row[7]+=100*N;row[8]+=7
   return
  }
  state.split=a+((cap-a-b)>>>1)
  row[10]++;if(adaptive!==2)rebuild=true
 }
 if(bypass){row[11]++;if(bad&&off===0&&N===unit&&!adaptive&&f===4)rebuild=false}
 bypass=false
 if(rebuild){state.lastA=0;state.lastB=state.split;row[12]++}
 const {id,A,lastA,lastB}=state
 let nf=0,nd=0,moved=0,slides=0
 // Move the right class out of the way before the left class grows.
 for(let turn=0;turn<2;turn++){
  const c=!wrong&&state.split>prev?1-turn:turn
  const mask=state.mask[c],pre=state.pre[c],base=c?state.split:0,end=c?lastB:lastA
  const stop=c?cap:state.split
  let ll=cap,lh=0
  let lo=cap,hi=0,loD=cap,hiD=0
  function active(i){
   const v=B[i*4+3]
   return D[i*4]>0&&!(c?v>.5:v<.5)
  }
  if(rebuild){
   mask.fill(0)
   for(let i=0;i<N;i++)if(active(i))mask[i>>>5]|=1<<(i&31)
  }else if(events){
   let m=0,last=c?prev:0,d=base-last
   // Compute all old ranks before mutating either membership or prefix.
   for(let p=0;p<=events;p++){
    const l=p<events?starts[p]:N,x=rank(mask,pre,l)
    // A class-local destination changes when its local rank changes,
    // even if its absolute index did not move in the shared CPU array.
    if(d!==(c?base-prev:0)&&x>last){ll=Math.min(ll,last+d);lh=Math.max(lh,x+d)}
    if(d&&x>last){plan[m++]=last;plan[m++]=x;plan[m++]=d}
    if(p<events){
     last=rank(mask,pre,ends[p])
     d-=last-x
     for(let i=l;i<ends[p];i++)if(active(i))d++
    }
   }
   assert(end+d<=stop)
   function slide(l,r,d){
    lo=Math.min(lo,l+d);hi=Math.max(hi,r+d)
    id.copyWithin(l+d,l,r)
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
  assert(next<=stop)
  if(rebuild){lo=base;hi=next}
  if(rebuild){
   let out=base
   for(let i=0;i<N;i++)if(active(i)){id[out]=i;full[nf++]=out++}
  }else{
   for(let p=0;p<events;p++){
    let out=rank(mask,pre,starts[p])
    ll=Math.min(ll,out);lo=Math.min(lo,out)
    for(let i=starts[p];i<ends[p];i++)if(active(i)){id[out]=i;full[nf++]=out++}
    lh=Math.max(lh,out);hi=Math.max(hi,out)
   }
    for(let w=0;w<W;w++){
     const members=mask[w]
     let x=members&liveBits[w]&~bits[w]
     while(x){
      const bit=x&-x
      const j=pre[w]+pop(members&(bit-1))
      loD=Math.min(loD,j);hiD=Math.max(hiD,j+1)
      nd++
       const i=w*32+31-Math.clz32(bit),x4=4*i,y4=4*j
       for(let k=4;k<6;k++){
        const u=S[k],v=A[k]
        v[y4]=u[x4];v[y4+1]=u[x4+1];v[y4+2]=u[x4+2];v[y4+3]=u[x4+3]
       }
       A[6][j]=S[6][i]
      x&=x-1
     }
    }
  }
  id.fill(-1,next,end)
  if(c)state.lastB=next;else state.lastA=next

  localLo[c]=rebuild?base:ll;localHi[c]=rebuild?next:lh
  onlyLo[c]=loD;onlyHi[c]=hiD
  staticLo[c]=lo;staticHi[c]=hi
  dynLo[c]=Math.min(lo,loD);dynHi[c]=Math.max(hi,hiD)
  if(next>base){row[5]++;row[6]+=next-base}
  if(hi>lo){row[7]+=(hi-lo)*64;row[8]+=4}
  if(dynHi[c]>dynLo[c]){row[7]+=(dynHi[c]-dynLo[c])*36;row[8]+=3}
 }
 assert(nf<=cap&&nd<=cap)
 copy(full,nf,0)
 row[1]+=nf;row[2]+=nd;row[3]+=moved;row[4]+=slides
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
// Mirror only modeled dirty intervals. Raw bypass uses both shader filters.
function verify(c,pos){
 const {id,A,split,lastA,lastB}=state
 if(bypass){
  for(let i=0;i<N;i++){
   if(D[i*4]<=0||(c?B[i*4+3]>.5:B[i*4+3]<.5))continue
   assert.equal(ids[c][pos],off+i)
   for(let k=0;k<7;k++){
    const w=widths[k]
    for(let j=0;j<w;j++)assert.equal(S[k][w*i+j],ref[c][k][w*pos+j])
   }
   pos++
  }
  return pos
 }
 const base=c?split:0,end=c?lastB:lastA
 for(let j=base;j<end;j++)assert.equal(off+id[j],ids[c][pos+j-base])
 for(let k=0;k<7;k++){
  const w=widths[k],lo=k<4?staticLo[c]:dynLo[c],hi=k<4?staticHi[c]:dynHi[c]
  if(lo<hi){
   assert(lo>=base&&hi<=end)
   mirror[k].set(A[k].subarray(lo*w,hi*w),lo*w)
  }
  const want=Buffer.from(ref[c][k].buffer,pos*w*4,(end-base)*w*4)
  for(const arr of [A,mirror])assert(Buffer.from(arr[k].buffer,base*w*4,(end-base)*w*4).equals(want),'attribute '+k)
 }
 return pos+end-base
}
// Two independent devices per strategy and cadence would hide VAO state errors.
// Instead all pages and both classes of one policy share one device.
function receiver(dev,policy,c,period){
 let g=null,base0=-1,size=0,draws=0
 let minS=N,maxS=0,minD=N,maxD=0,force=true
 function skip(){force=true}
 function dispose(){if(g)dev.drop(g);g=null}
 function present(f,totals){
  if(bypass){skip();return}
  const base=c?state.split:0,len=(c?state.lastB:state.lastA)-base
  const extent=c?cap-state.split:state.split
  const change=base0!==base
  const exact=policy==='view'
  if(policy==='last'){minS=N;maxS=0;minD=N;maxD=0}
  if(policy==='refresh'&&change)force=true
  const rel=policy!=='absolute'&&policy!=='view'
  const l=(rel?localLo[c]:staticLo[c])-base,h=(rel?localHi[c]:staticHi[c])-base
  if(h>l){
   minS=Math.min(minS,l);maxS=Math.max(maxS,h)
   minD=Math.min(minD,l);maxD=Math.max(maxD,h)
  }
  if(onlyHi[c]>onlyLo[c]){
   minD=Math.min(minD,onlyLo[c]-base);maxD=Math.max(maxD,onlyHi[c]-base)
  }
  if(f!==0&&f!==rounds-1&&(f+c+off/unit)%period!==0)return
  if(!len)return
  if(!g||(exact?(change||size!==extent):len>size)){
   dispose()
   size=exact?extent:Math.min(N,Math.ceil(len/256)*256)
   g=new T.InstancedBufferGeometry()
   for(let k=0;k<7;k++){
    const w=widths[k]
    const v=exact?new Float32Array(state.A[k].buffer,base*4*w,size*w):new Float32Array(size*w)
    const a=new T.InstancedBufferAttribute(v,w).setUsage(T.DynamicDrawUsage)
    a.words=new Uint32Array(v.buffer,v.byteOffset,v.length)
    g.setAttribute(names[k],a)
   }
   force=true
  }
  if(force){minS=minD=0;maxS=maxD=len}
  for(let k=0;k<7;k++){
   const lo=k<4?minS:minD,hi=Math.min(len,k<4?maxS:maxD)
   if(hi<=lo)continue
   const w=widths[k],a=g.attributes[names[k]]
   if(!exact){
    a.words.set(state.A[k].subarray((lo+base)*w,(hi+base)*w),lo*w)
    totals[0]+=(hi-lo)*w*4
   }
   if(!force){
    a._updateRange.offset=lo*w;a._updateRange.count=(hi-lo)*w
    a.needsUpdate=true
   }
  }
  assert.equal(dev.draw(g,len),len)
  for(let k=0;k<7;k++){
   const w=widths[k],n=len*w*4
   const got=Buffer.from(dev.read(k).buffer,0,n)
   const want=Buffer.from(state.A[k].buffer,base*w*4,n)
   if(!got.equals(want)){
    if(policy==='absolute'||policy==='last'){
     console.log('negative',policy,'frame',f,'page',off,'class',c,'attribute',names[k],'oldBase',base0,'newBase',base)
     process.exit(0)
    }
    throw Error(JSON.stringify({policy,f,off,c,k,base,base0,len,minS,maxS,minD,maxD}))
   }
  }
  totals[1]++
  totals[2]+=len
  minS=minD=N;maxS=maxD=0;force=false;base0=base
 }
 return {present,dispose}
}
return {step,verify,receiver}
}

// Source-only replay. No renderer or external dependencies.
const L=src.split('\n'),part=(i,j)=>L.slice(i-1,j).join('\n')
const declare=[[3,98],[243,354],[411,615],[646,659],[721,851],[902,962],[978,996],[1056,1060],[1243,1251],[2388,2388],[2414,2438],[2754,2754]].map(x=>part(...x)).join('\n')
let init=declare.replace('used = Math.max(used, n + 1);','$& fullMark(n);')
 .replace('Bd.at.iD.array[n * 4] = 0;', '$& fullMark(n);')
 .replace('Bd.tm.array[n] = t;', '$& changed(n);')
 .replace('A[k * 4 + 3] = 2;', '$& changed(k);')
if(mode==='event')init=init.replaceAll('ST[n] = 3;', '$& changed(n);')
let scatter=part(2885,2926)
let note=mode==='raw'?'':mode==='all'?'changed(i);':'if(ST[i]!==3)changed(i);'
if(mode==='guard')note='changed(i);'
if(mode==='guard')scatter=scatter.replace('P[a] = X[b];',`
 if(ST[i]===3&&p[a]===x[b]&&p[a+1]===x[b+1]&&p[a+2]===x[b+2]&&
 r[a]===q[a]&&r[a+1]===q[a+1]&&r[a+2]===q[a+2]&&r[a+3]===q[a+3])continue;
 P[a] = X[b];`)
scatter=scatter.replace('R[a + 3] = Q[a + 3];','$& '+note)
const source=init+`
 const x=new Uint32Array(X.buffer),q=new Uint32Array(Q.buffer),p=S[4],r=S[5]
 const att=i=>({array:new Float32Array(S[i].buffer),_updateRange:{}})
 Bd.at=Object.fromEntries(['iA','iB','iC','iD','iP','iQ'].map((k,j)=>[k,att(j)]))
 Bd.tm=att(6);Bd.tm.array.fill(-1e4);Bd.m=[{geometry:{}},{geometry:{}}]
 Bd.where=()=>null;Bd.lamps=()=>{}
 return {Bd,X,Q,ST,TY,act,loosen,kill,settle,mid,queueCrack,unqueueCrack,draw(){${scatter}},size(){return used}}
}`
let seed=347
const math=Object.create(Math)
math.random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32
const G={level,t:0,cam:{position:{x:0,y:10,z:0}}}
const V3=()=>({set(x,y,z){Object.assign(this,{x,y,z});return this}})
function hashI(i,j,k=0){
 let n=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(k|0,974634777)
 n=Math.imul(n^(n>>>13),1274126177)
 n=Math.imul(n^(n>>>15),2246822519)
 return ((n^(n>>>16))>>>0)/4294967296
}
const nop=()=>{}
const env={G,GY:4,HX:-8192,HS:16384,City:{shaders:{},grid:[],forget:nop,mark:nop},Rf:{drop:nop},
 Sh:{k:{}},Of:{room:()=>[]},Gd:{on:false},V3,hashI,Math:math,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),mix:(a,b,t)=>a+(b-a)*t,
 S,fullMark(i){bits[i>>>5]|=1<<(i&31)},changed(i){liveBits[i>>>5]|=1<<(i&31)}}
const sim=Function(...Object.keys(env),source)(...Object.values(env))
const {Bd,X,Q,ST,TY,act,mid,loosen,kill,settle}=sim
const jobs=[],standing=[]
function build(){
 let counts=[0,0]
 for(let k=0;Math.min(...counts)<N*.115;k++){
  const h=+(counts[1]<counts[0]),side=h?16:26
  const r={A:new Float32Array([k%12*26,Math.floor(k/12)*26,side,side]),B:new Float32Array([h?8.7:30,.25,.381,h?0:1]),Y:[4]}
  const T=Bd.smash([0,0,0,0,0,0,0,r,0],{y:8})
  assert(T&&T.left===T.cs.length);counts[h]+=T.left
  for(let i=0;i<T.cs.length;i++)jobs.push([T,i])
  assert(k<1000)
 }
 for(let j=jobs.length-1;j>0;j--){
  const k=Math.floor(math.random()*(j+1));[jobs[k],jobs[j]]=[jobs[j],jobs[k]]
 }
}
build()
let ix=0,waiting=[],flight=[],rest=[],opens=0,holes=0
function expand(){
 const [T,c]=jobs[ix++]
 if(!Bd.open(T,c))return
 const E=T.el.get(c)
 opens++
 for(const n of E.e)standing.push(n)
}
function advance(f){
 G.t=f/60
 if(!f)while(sim.size()<N*.72&&ix<jobs.length)expand()
 if(f===1){
  // Trigger the real wall/column edits and internal holes after expansion.
  for(const T of Bd.L){
   const p=mid(T,Math.floor(T.cs.length/2),V3())
   Bd.stage(T,p,3,{x:p.x+5,z:p.z})
  }
  const unique=[...new Set(standing)].filter(n=>ST[n]===1)
  for(let j=0;j<unique.length;j++){
   const n=unique[j]
   if(j%4===0)continue
   waiting.push(n)
  }
 }
 if(f>=1&&f<=16){
  const quota=bounded?Math.ceil(waiting.length/(17-f)):waiting.length
  for(let i=0;i<quota;i++){const n=waiting.pop();loosen(n,1,-1,0,1);flight.push(n)}
 }
 if(f>=2&&f<=21){
  const count=Math.ceil(flight.length/(bounded?Math.min(3,22-f):22-f))
  for(let j=0;j<count;j++){
   const n=flight.pop()
   X[n*3+1]=4.5
   if(j%9===0)sim.queueCrack(n)
   settle(n);rest.push(n)
   sim.unqueueCrack(n)
  }
 }
 if(f>=22&&f<110){
  // Reuse freed holes through the real allocator.
  for(let j=0;j<Math.ceil(N/3500)&&rest.length;j++){
   const n=rest.pop();kill(n);holes++
  }
  if(f%4===0&&ix<jobs.length)expand()
  for(let j=0;j<Math.floor(N/300)&&rest.length;j++){
   const n=rest.pop();loosen(n,1,-1,0,1);flight.push(n)
  }
  while(flight.length>Math.floor(N/60)){
   const n=flight.shift();X[n*3]+=0.125;settle(n);rest.unshift(n)
  }
 }
 for(const n of flight){X[n*3]+=0.03125;Q[n*4+1]=f/256;Q[n*4+3]=Math.sqrt(1-(f/256)**2)}
 // Scripted pose stream with explicit refresh, no integration or act budget.
 act.length=0;Bd.fin=1;Bd.dirty=0
}
const layouts=[]
function layout(size,adaptive,pad=0){
 const pages=[]
 for(let i=0;i<N;i+=size)pages.push(page(i,Math.min(size,N-i),adaptive,pad))
 layouts.push({name:size+(adaptive===2?'s':adaptive?'a':'f')+(pad?'+'+pad:''),pages,rows:[]})
}
const unit=[1024,2048,8192][level]
layout(unit,2)
const negative=process.argv.includes('--absolute')?'absolute':process.argv.includes('--last')?'last':''
const policies=negative?[[negative,negative==='last'?4:1]]:[['view',1],['refresh',1],['relative',1],['view',4],['refresh',4],['relative',4]]
const trials=policies.map(([policy,period])=>{
 const dev=device(),totals=[0,0,0],rows=[]
 const clients=layouts[0].pages.flatMap(p=>[0,1].map(c=>p.receiver(dev,policy,c,period)))
 return {policy,period,dev,totals,clients,rows}
})
function check(o,cnt){
 for(let c=0;c<2;c++){
  let p=0
  for(const a of o.pages)p=a.verify(c,p)
  assert.equal(p,cnt[c])
 }
}
const times=[]
const rounds=swing?240:stress?16:132
function forced(f){
 // Page 0: nearly full, one over class quota, two over total, and back.
 const m=Math.ceil(unit*9/16)
 if([0,1,2,4,7,9,11,13].includes(f)){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[i*4+3]=i<([1,2,4].includes(f)?m+(f===2?3:1):unit/2)?1:0
   if(f===7||f===9||f===11){
    const dual=unit/8+(f===7?0:f===9?2:4)
    B[i*4+3]=i<dual?.5:(i-dual)%2
   }
   bits[i>>>5]|=1<<(i&31)
  }
 }
 if(f===3||f===10){
  S[4][7]^=777
  liveBits[0]|=2
 }
 if(f===4||f===13){
  // Recover exactly the previous layout without re-reporting unchanged slots 0 and 1.
  bits[0]&=~3
  for(let i=0;i<unit;i++)B[i*4+3]=i<unit/2?1:0
  if(f===13)for(let i=0;i<unit;i++)B[i*4+3]=i<unit/8?.5:(i-unit/8)%2
 }
}
// Oscillating class demand near the joint capacity, across the first page.
// Leave exactly 1/8 of page slots in both classes (Float32 rounding).
function oscillate(f){
 const dual=plain?0:unit>>>3,center=(unit+dual)>>>1
 if(f===0){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[4*i+3]=i<dual?.5+2**-27:i<center?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 const delta=(plain?unit/16:0)+[1,8,32,33,64][Math.floor(f/48)]
 const l=center-delta,r=center+delta
 for(let i=l;i<r;i++){
  B[4*i+3]=(f&1)?0:1
  bits[i>>>5]|=1<<(i&31)
 }
 // prevent carryover on transitions and keep inactive indices stationary
 if(!(f%48)){
  for(let i=center-unit/16-64;i<center+unit/16+64;i++){
   B[i*4+3]=i<center+delta?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 for(let j=0;j<16;j++){
  const i=(j*29+3)%(unit>>>3)
  S[4][i*4]=f+j
  liveBits[i>>>5]|=1<<(i&31)
 }
}
// High occupancy variation, includes class flips, holes, two-class records,
// word edges, source page boundaries and the final partial page.
function fuzzFrame(f){
 let z=(f+1)*747
 const rnd=()=> (z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296
 for(let base=0;base<N;base+=unit){
  const len=Math.min(unit,N-base),block=(f+(base/unit)*7)%61
  const n=block===0?len:block===18?Math.floor(len*.4):block===33?Math.floor(len*.25):9
  for(let k=0;k<n;k++){
   const i=base+(n===len?k:k<5?[0,31,32,len-2,len-1][k]:Math.floor(rnd()*len))
   D[4*i]=block===50||rnd()<.015?0:1
   B[4*i+3]=rnd()<(block<18?.04:block<33?.83:.003)?.5:+(rnd()<(block%6<3?.96:.03))
   S[0][4*i]=f*100000+i
   bits[i>>>5]|=1<<(i&31)
  }
  for(let k=0;k<20;k++){
   const i=base+Math.floor(rnd()*len)
   S[5][4*i]=i+f
   liveBits[i>>>5]|=1<<(i&31)
  }
 }
}
for(let f=0;f<rounds;f++){
 if((!stress&&!swing&&!fuzz)||f===0)advance(f)
 const s=performance.now()
 if((!stress&&!swing&&!fuzz)||!f)sim.draw()
 times.push(Math.round((performance.now()-s)*1000))
 if(fuzz)fuzzFrame(f);else if(swing)oscillate(f);else if(stress)forced(f)
 for(let j=0;j<layouts.length;j++){
  const o=layouts[(f+(reverse?layouts.length-1-j:j))%layouts.length]
  const row=Array(13).fill(0),t=performance.now()
  for(const a of o.pages)a.step(f,row)
  row[0]=Math.round((performance.now()-t)*1000)
  o.rows.push(row)
 }
 const cnt=reference()
 for(const o of layouts){
  check(o,cnt)
  for(const v of trials){
   const before=v.dev.stats(),t=v.totals.slice()
   for(const x of v.clients)x.present(f,v.totals)
   const end=v.dev.stats()
   v.rows.push([...end.map((n,i)=>i<4?n-before[i]:n),...v.totals.map((n,i)=>n-t[i]),o.rows.at(-1)[9],o.rows.at(-1)[10]])
  }
 }
 bits.fill(0);liveBits.fill(0)
}
assert(!negative)
for(const v of trials){
 const {rows,policy,period}=v
 console.log('raw',policy,period,JSON.stringify(rows))
 for(const [lo,hi] of [[0,rounds],...(swing?[[8,48],[200,240]]:stress?[]:[[22,110],[110,132]])]){
  const r=rows.slice(lo,hi)
  const stats=r.reduce((a,b)=>b.map((x,i)=>i===4||i===5?Math.max(a[i],x):a[i]+x),Array(11).fill(0))
  console.log('total',N,policy,period,lo,hi,...stats)
 }
 for(const x of v.clients)x.dispose()
 assert.equal(v.dev.stats()[4],0)
}
console.log('checked',N,rounds,trials.length)

}else if(process.argv.includes('--slide')){
const timed=process.argv.includes('--bench')
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)

// Pin local Three and expose only the two internal functions used in this test.
const lib=fs.readFileSync(process.argv[3],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(lib)+'\0'+lib).digest('hex'),'b478f5709ec3c218cb21d02422be410229e07c4e')
const T={}
Function('module','exports',lib.replace('t.REVISION=', 't.attributesForTest=_r,t.bindingForTest=Tr,t.REVISION='))({exports:T},T)
assert.equal(T.REVISION,'159')
const clip=lib.match(/const t=void 0!==n\._maxInstanceCount\?n\._maxInstanceCount:1\/0,e=Math.min\(n.instanceCount,t\)/)[0]
const count=Function('n',clip+';return e')
const names=['iA','iB','iC','iD','iP','iQ','iT']
const attrs=Object.fromEntries(names.map((k,i)=>[k,{location:i,locationSize:1}]))
const prog={id:31,getAttributes:()=>attrs}
const noop=()=>{}
function device(){
 let active,vao,bytes=0,peak=0,calls=0,alloc=0,tx=0,ptr=0
 const gl={FLOAT:5126,INT:5124,UNSIGNED_INT:5125,ARRAY_BUFFER:34962,MAX_VERTEX_ATTRIBS:34921,
  getParameter:()=>16,createVertexArray:()=>[],bindVertexArray(v){vao=v},deleteVertexArray:noop,
  enableVertexAttribArray:noop,disableVertexAttribArray:noop,vertexAttribDivisor:noop,
  createBuffer:()=>({}),bindBuffer(t,b){active=b},
  deleteBuffer(b){bytes-=b.data.byteLength;b.data=null},
  bufferData(t,v){active.data=new Uint8Array(v.byteLength);active.data.set(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))
    bytes+=v.byteLength;peak=Math.max(peak,bytes);alloc++;tx+=v.byteLength;calls++},
  bufferSubData(t,off,v,start=0,len=0){
    const n=(len||v.length-start)*4
    active.data.set(new Uint8Array(v.buffer,v.byteOffset+start*4,n),off)
    tx+=n;calls++
  },
  vertexAttribPointer(i,size,type,norm,stride,offset){
   assert(type===5126&&stride===size*4&&offset===0)
   vao[i]=active;ptr++
  }}
 const cap={isWebGL2:true},a=T.attributesForTest(gl,cap),b=T.bindingForTest(gl,{},a,cap)
 function draw(g,n){
   for(const x of Object.values(g.attributes))a.update(x,gl.ARRAY_BUFFER)
   g.instanceCount=n
   b.setup({}, {},prog,g,null)
   return count(g)
 }
 function drop(g){
  b.releaseStatesOfGeometry(g)
  for(const x of Object.values(g.attributes))a.remove(x)
 }
 return {draw,drop,read:k=>vao[k].data,stats:()=>[tx,calls,alloc,ptr,bytes,peak]}
}
function testCaps(){
 const dev=device(),g=new T.InstancedBufferGeometry()
 const make=n=>new T.InstancedBufferAttribute(new Float32Array(n*4),4)
 g.setAttribute('iA',make(8))
 assert.equal(dev.draw(g,8),8)
 const old=g.attributes.iA
 old.array=new Float32Array(12*4);old.needsUpdate=true
 assert.throws(()=>dev.draw(g,12),e=>{console.log('resize',e.message);return /Resizing/.test(e.message)})
 dev.drop(g);g.setAttribute('iA',make(12))
 const n=dev.draw(g,12);console.log('replaced attribute without resetting geometry cap',n,'requested',12);assert.equal(n,8)
 dev.drop(g)
 const fresh=new T.InstancedBufferGeometry()
 fresh.setAttribute('iA',make(12))
 assert.equal(dev.draw(fresh,12),12);dev.drop(fresh);assert.equal(dev.stats()[4],0)
 console.log('fresh geometry',12)
}
testCaps()

const level=Number(process.argv[4]??2)
assert([0,1,2].includes(level))
const N=[6000,15000,56000][level],reverse=process.argv.includes('--reverse')
const stress=process.argv.includes('--stress'),bad=process.argv.includes('--bad'),bounded=true
const plain=process.argv.includes('--plain')
const fuzz=process.argv.includes('--fuzz')
const shift=process.argv.includes('--shift'),wrong=process.argv.includes('--wrong')
const swing=process.argv.includes('--swing')
const mode='guard'
const widths=[4,4,4,4,4,4,1]
const array=()=>widths.map(w=>new Uint32Array(N*w))
const S=array(),B=new Float32Array(S[1].buffer),D=new Float32Array(S[3].buffer)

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

const bits=new Uint32Array(Math.ceil(N/32))
const liveBits=new Uint32Array(bits.length)
const starts=new Int32Array(769),ends=new Int32Array(769),plan=new Int32Array(3*769),full=new Int32Array(2*Math.ceil(N*9/16)+128)
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}


function page(off,N,adaptive,pad){
 const S2=S.map((a,k)=>a.subarray(off*widths[k],(off+N)*widths[k]))
 const b=new Float32Array(S2[1].buffer,S2[1].byteOffset,N*4),d=new Float32Array(S2[3].buffer,S2[3].byteOffset,N*4)
 const W=Math.ceil(N/32),struct=bits.subarray(off>>>5,(off>>>5)+W),motion=liveBits.subarray(off>>>5,(off>>>5)+W)
 return kernel(off,N,adaptive,pad,S2,b,d,struct,motion,W)
}
function kernel(off,N,adaptive,pad,S,B,D,bits,liveBits,W){
const cap=2*(Math.ceil(N*9/16)+pad)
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

function alloc(){
 return {mask:[new Uint32Array(W),new Uint32Array(W)],pre:[new Uint16Array(W+1),new Uint16Array(W+1)],lastA:0,lastB:cap/2,id:new Int32Array(cap).fill(-1),
   A:widths.map(w=>new Uint32Array((cap+255)*w)),rows:[]}
}
const state=alloc()
state.split=cap/2
let bypass=false
const localLo=[0,0],localHi=[0,0],onlyLo=[0,0],onlyHi=[0,0]
const staticLo=[0,0],staticHi=[0,0],dynLo=[0,0],dynHi=[0,0]
const mirror=widths.map(w=>new Uint32Array(cap*w).fill(0xdeadbeef))
function step(f,row){
 const limit=768,events=ranges(starts,ends,limit)
 let rebuild=!f||events>limit||bypass
 let a=0,b=0
 // Exact capacity preflight, no movement until both counts are known.
 if(rebuild){
  for(let i=0;i<N;i++)if(D[4*i]>0){
   const w=B[4*i+3]
   if(!(w<.5))a++
   if(!(w>.5))b++
  }
 }else{
  a=state.lastA;b=state.lastB-state.split
  for(let j=0;j<events;j++)for(let i=starts[j];i<ends[j];i++){
   const k=i>>>5,bit=1<<(i&31)
   if(state.mask[0][k]&bit)a--
   if(state.mask[1][k]&bit)b--
   if(D[i*4]>0){
    const w=B[i*4+3]
    if(!(w<.5))a++
    if(!(w>.5))b++
   }
  }
 }
 const prev=state.split
 if(a>state.split||b>cap-state.split){
  if(!adaptive||a+b>cap){
   bypass=true;row[9]++
   row[5]+=2;row[6]+=2*N;row[7]+=100*N;row[8]+=7
   return
  }
  state.split=a+((cap-a-b)>>>1)
  row[10]++;if(adaptive!==2)rebuild=true
 }
 if(bypass){row[11]++;if(bad&&off===0&&N===unit&&!adaptive&&f===4)rebuild=false}
 bypass=false
 if(rebuild){state.lastA=0;state.lastB=state.split;row[12]++}
 const {id,A,lastA,lastB}=state
 let nf=0,nd=0,moved=0,slides=0
 // Move the right class out of the way before the left class grows.
 for(let turn=0;turn<2;turn++){
  const c=!wrong&&state.split>prev?1-turn:turn
  const mask=state.mask[c],pre=state.pre[c],base=c?state.split:0,end=c?lastB:lastA
  const stop=c?cap:state.split
  let ll=cap,lh=0
  let lo=cap,hi=0,loD=cap,hiD=0
  function active(i){
   const v=B[i*4+3]
   return D[i*4]>0&&!(c?v>.5:v<.5)
  }
  if(rebuild){
   mask.fill(0)
   for(let i=0;i<N;i++)if(active(i))mask[i>>>5]|=1<<(i&31)
  }else if(events){
   let m=0,last=c?prev:0,d=base-last
   // Compute all old ranks before mutating either membership or prefix.
   for(let p=0;p<=events;p++){
    const l=p<events?starts[p]:N,x=rank(mask,pre,l)
    // A class-local destination changes when its local rank changes,
    // even if its absolute index did not move in the shared CPU array.
    if(d!==(c?base-prev:0)&&x>last){ll=Math.min(ll,last+d);lh=Math.max(lh,x+d)}
    if(d&&x>last){plan[m++]=last;plan[m++]=x;plan[m++]=d}
    if(p<events){
     last=rank(mask,pre,ends[p])
     d-=last-x
     for(let i=l;i<ends[p];i++)if(active(i))d++
    }
   }
   assert(end+d<=stop)
   function slide(l,r,d){
    lo=Math.min(lo,l+d);hi=Math.max(hi,r+d)
    id.copyWithin(l+d,l,r)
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
  assert(next<=stop)
  if(rebuild){lo=base;hi=next}
  if(rebuild){
   let out=base
   for(let i=0;i<N;i++)if(active(i)){id[out]=i;full[nf++]=out++}
  }else{
   for(let p=0;p<events;p++){
    let out=rank(mask,pre,starts[p])
    ll=Math.min(ll,out);lo=Math.min(lo,out)
    for(let i=starts[p];i<ends[p];i++)if(active(i)){id[out]=i;full[nf++]=out++}
    lh=Math.max(lh,out);hi=Math.max(hi,out)
   }
    for(let w=0;w<W;w++){
     const members=mask[w]
     let x=members&liveBits[w]&~bits[w]
     while(x){
      const bit=x&-x
      const j=pre[w]+pop(members&(bit-1))
      loD=Math.min(loD,j);hiD=Math.max(hiD,j+1)
      nd++
       const i=w*32+31-Math.clz32(bit),x4=4*i,y4=4*j
       for(let k=4;k<6;k++){
        const u=S[k],v=A[k]
        v[y4]=u[x4];v[y4+1]=u[x4+1];v[y4+2]=u[x4+2];v[y4+3]=u[x4+3]
       }
       A[6][j]=S[6][i]
      x&=x-1
     }
    }
  }
  id.fill(-1,next,end)
  if(c)state.lastB=next;else state.lastA=next

  localLo[c]=rebuild?base:ll;localHi[c]=rebuild?next:lh
  onlyLo[c]=loD;onlyHi[c]=hiD
  staticLo[c]=lo;staticHi[c]=hi
  dynLo[c]=Math.min(lo,loD);dynHi[c]=Math.max(hi,hiD)
  if(next>base){row[5]++;row[6]+=next-base}
  if(hi>lo){row[7]+=(hi-lo)*64;row[8]+=4}
  if(dynHi[c]>dynLo[c]){row[7]+=(dynHi[c]-dynLo[c])*36;row[8]+=3}
 }
 assert(nf<=cap&&nd<=cap)
 copy(full,nf,0)
 row[1]+=nf;row[2]+=nd;row[3]+=moved;row[4]+=slides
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
// Mirror only modeled dirty intervals. Raw bypass uses both shader filters.
function verify(c,pos){
 const {id,A,split,lastA,lastB}=state
 if(bypass){
  for(let i=0;i<N;i++){
   if(D[i*4]<=0||(c?B[i*4+3]>.5:B[i*4+3]<.5))continue
   assert.equal(ids[c][pos],off+i)
   for(let k=0;k<7;k++){
    const w=widths[k]
    for(let j=0;j<w;j++)assert.equal(S[k][w*i+j],ref[c][k][w*pos+j])
   }
   pos++
  }
  return pos
 }
 const base=c?split:0,end=c?lastB:lastA
 for(let j=base;j<end;j++)assert.equal(off+id[j],ids[c][pos+j-base])
 for(let k=0;k<7;k++){
  const w=widths[k],lo=k<4?staticLo[c]:dynLo[c],hi=k<4?staticHi[c]:dynHi[c]
  if(lo<hi){
   assert(lo>=base&&hi<=end)
   mirror[k].set(A[k].subarray(lo*w,hi*w),lo*w)
  }
  const want=Buffer.from(ref[c][k].buffer,pos*w*4,(end-base)*w*4)
  for(const arr of [A,mirror])assert(Buffer.from(arr[k].buffer,base*w*4,(end-base)*w*4).equals(want),'attribute '+k)
 }
 return pos+end-base
}
// Two independent devices per strategy and cadence would hide VAO state errors.
// Instead all pages and both classes of one policy share one device.
function receiver(dev,policy,c,period){
 let g=null,base0=-1,size=0,draws=0
 let minS=N,maxS=0,minD=N,maxD=0,force=true
 function skip(){force=true}
 function dispose(){if(g)dev.drop(g);g=null}
 function present(f,totals){
  if(bypass){skip();return}
  const base=c?state.split:0,len=(c?state.lastB:state.lastA)-base
  const extent=c?cap-state.split:state.split
  const change=base0!==base
  const exact=policy==='view',tight=policy==='tight',slide=tight||policy==='slide'
  const room=cap-base+(tight?0:255)
  if(policy==='last'){minS=N;maxS=0;minD=N;maxD=0}
  if(policy==='refresh'&&change)force=true
  const rel=policy!=='absolute'&&policy!=='view'
  const l=(rel?localLo[c]:staticLo[c])-base,h=(rel?localHi[c]:staticHi[c])-base
  if(h>l){
   minS=Math.min(minS,l);maxS=Math.max(maxS,h)
   minD=Math.min(minD,l);maxD=Math.max(maxD,h)
  }
  if(onlyHi[c]>onlyLo[c]){
   minD=Math.min(minD,onlyLo[c]-base);maxD=Math.max(maxD,onlyHi[c]-base)
  }
  if(f!==0&&f!==rounds-1&&(f+c+off/unit)%period!==0)return
  if(!len)return
  const fresh=!g||(exact?(change||size!==extent):len>size||(slide&&size>room))
  if(fresh){
   dispose()
   size=exact?extent:Math.min(slide?room:N,N,Math.ceil(len/256)*256)
   g=new T.InstancedBufferGeometry()
   for(let k=0;k<7;k++){
    const w=widths[k]
    const v=(exact||slide)?new Float32Array(state.A[k].buffer,base*4*w,size*w):new Float32Array(size*w)
    const a=new T.InstancedBufferAttribute(v,w).setUsage(T.DynamicDrawUsage)
    if(!slide&&!exact)a.words=new Uint32Array(v.buffer,v.byteOffset,v.length)
    g.setAttribute(names[k],a)
   }
   force=true
  }
  if(slide&&change&&!fresh){
   for(let k=0;k<7;k++){
    const w=widths[k],a=g.attributes[names[k]]
    const movedView=new Float32Array(state.A[k].buffer,base*4*w,size*w)
    assert.equal(a.array.length,movedView.length)
    a.array=movedView
    totals[3]++
   }
  }
  if(force){minS=minD=0;maxS=maxD=len}
  for(let k=0;k<7;k++){
   const lo=k<4?minS:minD,hi=Math.min(len,k<4?maxS:maxD)
   if(hi<=lo)continue
   const w=widths[k],a=g.attributes[names[k]]
   if(!exact&&!slide){
    a.words.set(state.A[k].subarray((lo+base)*w,(hi+base)*w),lo*w)
    totals[0]+=(hi-lo)*w*4
   }
   if(!fresh){
    a._updateRange.offset=lo*w;a._updateRange.count=(hi-lo)*w
    a.needsUpdate=true
   }
  }
  assert.equal(dev.draw(g,len),len)
  if(!timed)for(let k=0;k<7;k++){
   const w=widths[k],n=len*w*4
   const got=Buffer.from(dev.read(k).buffer,0,n)
   const want=Buffer.from(state.A[k].buffer,base*w*4,n)
   if(!got.equals(want)){
    if(policy==='absolute'||policy==='last'){
     console.log('negative',policy,'frame',f,'page',off,'class',c,'attribute',names[k],'oldBase',base0,'newBase',base)
     process.exit(0)
    }
    throw Error(JSON.stringify({policy,f,off,c,k,base,base0,len,minS,maxS,minD,maxD}))
   }
  }
  totals[1]++
  totals[2]+=len
  minS=minD=N;maxS=maxD=0;force=false;base0=base
 }
 return {present,dispose}
}
return {step,verify,receiver}
}

// Source-only replay. No renderer or external dependencies.
const L=src.split('\n'),part=(i,j)=>L.slice(i-1,j).join('\n')
const declare=[[3,98],[243,354],[411,615],[646,659],[721,851],[902,962],[978,996],[1056,1060],[1243,1251],[2388,2388],[2414,2438],[2754,2754]].map(x=>part(...x)).join('\n')
let init=declare.replace('used = Math.max(used, n + 1);','$& fullMark(n);')
 .replace('Bd.at.iD.array[n * 4] = 0;', '$& fullMark(n);')
 .replace('Bd.tm.array[n] = t;', '$& changed(n);')
 .replace('A[k * 4 + 3] = 2;', '$& changed(k);')
if(mode==='event')init=init.replaceAll('ST[n] = 3;', '$& changed(n);')
let scatter=part(2885,2926)
let note=mode==='raw'?'':mode==='all'?'changed(i);':'if(ST[i]!==3)changed(i);'
if(mode==='guard')note='changed(i);'
if(mode==='guard')scatter=scatter.replace('P[a] = X[b];',`
 if(ST[i]===3&&p[a]===x[b]&&p[a+1]===x[b+1]&&p[a+2]===x[b+2]&&
 r[a]===q[a]&&r[a+1]===q[a+1]&&r[a+2]===q[a+2]&&r[a+3]===q[a+3])continue;
 P[a] = X[b];`)
scatter=scatter.replace('R[a + 3] = Q[a + 3];','$& '+note)
const source=init+`
 const x=new Uint32Array(X.buffer),q=new Uint32Array(Q.buffer),p=S[4],r=S[5]
 const att=i=>({array:new Float32Array(S[i].buffer),_updateRange:{}})
 Bd.at=Object.fromEntries(['iA','iB','iC','iD','iP','iQ'].map((k,j)=>[k,att(j)]))
 Bd.tm=att(6);Bd.tm.array.fill(-1e4);Bd.m=[{geometry:{}},{geometry:{}}]
 Bd.where=()=>null;Bd.lamps=()=>{}
 return {Bd,X,Q,ST,TY,act,loosen,kill,settle,mid,queueCrack,unqueueCrack,draw(){${scatter}},size(){return used}}
}`
let seed=347
const math=Object.create(Math)
math.random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32
const G={level,t:0,cam:{position:{x:0,y:10,z:0}}}
const V3=()=>({set(x,y,z){Object.assign(this,{x,y,z});return this}})
function hashI(i,j,k=0){
 let n=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(k|0,974634777)
 n=Math.imul(n^(n>>>13),1274126177)
 n=Math.imul(n^(n>>>15),2246822519)
 return ((n^(n>>>16))>>>0)/4294967296
}
const nop=()=>{}
const env={G,GY:4,HX:-8192,HS:16384,City:{shaders:{},grid:[],forget:nop,mark:nop},Rf:{drop:nop},
 Sh:{k:{}},Of:{room:()=>[]},Gd:{on:false},V3,hashI,Math:math,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),mix:(a,b,t)=>a+(b-a)*t,
 S,fullMark(i){bits[i>>>5]|=1<<(i&31)},changed(i){liveBits[i>>>5]|=1<<(i&31)}}
const sim=Function(...Object.keys(env),source)(...Object.values(env))
const {Bd,X,Q,ST,TY,act,mid,loosen,kill,settle}=sim
const jobs=[],standing=[]
function build(){
 let counts=[0,0]
 for(let k=0;Math.min(...counts)<N*.115;k++){
  const h=+(counts[1]<counts[0]),side=h?16:26
  const r={A:new Float32Array([k%12*26,Math.floor(k/12)*26,side,side]),B:new Float32Array([h?8.7:30,.25,.381,h?0:1]),Y:[4]}
  const T=Bd.smash([0,0,0,0,0,0,0,r,0],{y:8})
  assert(T&&T.left===T.cs.length);counts[h]+=T.left
  for(let i=0;i<T.cs.length;i++)jobs.push([T,i])
  assert(k<1000)
 }
 for(let j=jobs.length-1;j>0;j--){
  const k=Math.floor(math.random()*(j+1));[jobs[k],jobs[j]]=[jobs[j],jobs[k]]
 }
}
build()
let ix=0,waiting=[],flight=[],rest=[],opens=0,holes=0
function expand(){
 const [T,c]=jobs[ix++]
 if(!Bd.open(T,c))return
 const E=T.el.get(c)
 opens++
 for(const n of E.e)standing.push(n)
}
function advance(f){
 G.t=f/60
 if(!f)while(sim.size()<N*.72&&ix<jobs.length)expand()
 if(f===1){
  // Trigger the real wall/column edits and internal holes after expansion.
  for(const T of Bd.L){
   const p=mid(T,Math.floor(T.cs.length/2),V3())
   Bd.stage(T,p,3,{x:p.x+5,z:p.z})
  }
  const unique=[...new Set(standing)].filter(n=>ST[n]===1)
  for(let j=0;j<unique.length;j++){
   const n=unique[j]
   if(j%4===0)continue
   waiting.push(n)
  }
 }
 if(f>=1&&f<=16){
  const quota=bounded?Math.ceil(waiting.length/(17-f)):waiting.length
  for(let i=0;i<quota;i++){const n=waiting.pop();loosen(n,1,-1,0,1);flight.push(n)}
 }
 if(f>=2&&f<=21){
  const count=Math.ceil(flight.length/(bounded?Math.min(3,22-f):22-f))
  for(let j=0;j<count;j++){
   const n=flight.pop()
   X[n*3+1]=4.5
   if(j%9===0)sim.queueCrack(n)
   settle(n);rest.push(n)
   sim.unqueueCrack(n)
  }
 }
 if(f>=22&&f<110){
  // Reuse freed holes through the real allocator.
  for(let j=0;j<Math.ceil(N/3500)&&rest.length;j++){
   const n=rest.pop();kill(n);holes++
  }
  if(f%4===0&&ix<jobs.length)expand()
  for(let j=0;j<Math.floor(N/300)&&rest.length;j++){
   const n=rest.pop();loosen(n,1,-1,0,1);flight.push(n)
  }
  while(flight.length>Math.floor(N/60)){
   const n=flight.shift();X[n*3]+=0.125;settle(n);rest.unshift(n)
  }
 }
 for(const n of flight){X[n*3]+=0.03125;Q[n*4+1]=f/256;Q[n*4+3]=Math.sqrt(1-(f/256)**2)}
 // Scripted pose stream with explicit refresh, no integration or act budget.
 act.length=0;Bd.fin=1;Bd.dirty=0
}
const layouts=[]
function layout(size,adaptive,pad=0){
 const pages=[]
 for(let i=0;i<N;i+=size)pages.push(page(i,Math.min(size,N-i),adaptive,pad))
 layouts.push({name:size+(adaptive===2?'s':adaptive?'a':'f')+(pad?'+'+pad:''),pages,rows:[]})
}
const unit=[1024,2048,8192][level]
layout(unit,2)
const negative=process.argv.includes('--absolute')?'absolute':process.argv.includes('--last')?'last':''
const policies=negative?[[negative,negative==='last'?4:1]]:[['view',1],['slide',1],['tight',1],['relative',1],['view',4],['slide',4],['tight',4],['relative',4]]
if(timed)assert(!negative)
const trials=policies.filter(([,p])=>!timed||p===1).map(([policy,period])=>{
 const dev=device(),totals=[0,0,0,0],rows=[]
 const clients=layouts[0].pages.flatMap(p=>[0,1].map(c=>p.receiver(dev,policy,c,period)))
 return {policy,period,dev,totals,clients,rows,us:[]}
})
function check(o,cnt){
 for(let c=0;c<2;c++){
  let p=0
  for(const a of o.pages)p=a.verify(c,p)
  assert.equal(p,cnt[c])
 }
}
const times=[]
const rounds=swing?240:stress?16:132
function forced(f){
 // Page 0: nearly full, one over class quota, two over total, and back.
 const m=Math.ceil(unit*9/16)
 if([0,1,2,4,7,9,11,13].includes(f)){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[i*4+3]=i<([1,2,4].includes(f)?m+(f===2?3:1):unit/2)?1:0
   if(f===7||f===9||f===11){
    const dual=unit/8+(f===7?0:f===9?2:4)
    B[i*4+3]=i<dual?.5:(i-dual)%2
   }
   bits[i>>>5]|=1<<(i&31)
  }
 }
 if(f===3||f===10){
  S[4][7]^=777
  liveBits[0]|=2
 }
 if(f===4||f===13){
  // Recover exactly the previous layout without re-reporting unchanged slots 0 and 1.
  bits[0]&=~3
  for(let i=0;i<unit;i++)B[i*4+3]=i<unit/2?1:0
  if(f===13)for(let i=0;i<unit;i++)B[i*4+3]=i<unit/8?.5:(i-unit/8)%2
 }
}
// Oscillating class demand near the joint capacity, across the first page.
// Leave exactly 1/8 of page slots in both classes (Float32 rounding).
function oscillate(f){
 const dual=plain?0:unit>>>3,center=(unit+dual)>>>1
 if(f===0){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[4*i+3]=i<dual?.5+2**-27:i<center?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 const delta=(plain?unit/16:0)+[1,8,32,33,64][Math.floor(f/48)]
 const l=center-delta,r=center+delta
 for(let i=l;i<r;i++){
  B[4*i+3]=(f&1)?0:1
  bits[i>>>5]|=1<<(i&31)
 }
 // prevent carryover on transitions and keep inactive indices stationary
 if(!(f%48)){
  for(let i=center-unit/16-64;i<center+unit/16+64;i++){
   B[i*4+3]=i<center+delta?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 for(let j=0;j<16;j++){
  const i=(j*29+3)%(unit>>>3)
  S[4][i*4]=f+j
  liveBits[i>>>5]|=1<<(i&31)
 }
}
// High occupancy variation, includes class flips, holes, two-class records,
// word edges, source page boundaries and the final partial page.
function fuzzFrame(f){
 let z=(f+1)*747
 const rnd=()=> (z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296
 for(let base=0;base<N;base+=unit){
  const len=Math.min(unit,N-base),block=(f+(base/unit)*7)%61
  const n=block===0?len:block===18?Math.floor(len*.4):block===33?Math.floor(len*.25):9
  for(let k=0;k<n;k++){
   const i=base+(n===len?k:k<5?[0,31,32,len-2,len-1][k]:Math.floor(rnd()*len))
   D[4*i]=block===50||rnd()<.015?0:1
   B[4*i+3]=rnd()<(block<18?.04:block<33?.83:.003)?.5:+(rnd()<(block%6<3?.96:.03))
   S[0][4*i]=f*100000+i
   bits[i>>>5]|=1<<(i&31)
  }
  for(let k=0;k<20;k++){
   const i=base+Math.floor(rnd()*len)
   S[5][4*i]=i+f
   liveBits[i>>>5]|=1<<(i&31)
  }
 }
}
for(let f=0;f<rounds;f++){
 if((!stress&&!swing&&!fuzz)||f===0)advance(f)
 const s=performance.now()
 if((!stress&&!swing&&!fuzz)||!f)sim.draw()
 times.push(Math.round((performance.now()-s)*1000))
 if(fuzz)fuzzFrame(f);else if(swing)oscillate(f);else if(stress)forced(f)
 for(let j=0;j<layouts.length;j++){
  const o=layouts[(f+(reverse?layouts.length-1-j:j))%layouts.length]
  const row=Array(13).fill(0),t=performance.now()
  for(const a of o.pages)a.step(f,row)
  row[0]=Math.round((performance.now()-t)*1000)
  o.rows.push(row)
 }
 const cnt=timed?null:reference()
 for(const o of layouts){
  if(!timed)check(o,cnt)
  for(let j=0;j<trials.length;j++){
   const v=trials[(f+(reverse?trials.length-1-j:j))%trials.length]
   const before=v.dev.stats(),t=v.totals.slice()
   const begin=performance.now()
   for(const x of v.clients)x.present(f,v.totals)
   v.us.push(Math.round((performance.now()-begin)*1000))
   const end=v.dev.stats()
   v.rows.push([...end.map((n,i)=>i<4?n-before[i]:n),...v.totals.map((n,i)=>n-t[i]),o.rows.at(-1)[9],o.rows.at(-1)[10]])
  }
 }
 bits.fill(0);liveBits.fill(0)
}
assert(!negative)
for(const v of trials){
 const {rows,policy,period}=v
 if(timed)console.log('microseconds',policy,JSON.stringify(v.us))
 else console.log('raw',policy,period,JSON.stringify(rows))
 for(const [lo,hi] of [[0,rounds],...(swing?[[8,48],[200,240]]:stress?[]:[[22,110],[110,132]])]){
  const r=rows.slice(lo,hi)
  const stats=r.reduce((a,b)=>b.map((x,i)=>i===4||i===5?Math.max(a[i],x):a[i]+x),Array(12).fill(0))
  console.log('total',N,policy,period,lo,hi,...stats)
 }
 for(const x of v.clients)x.dispose()
 assert.equal(v.dev.stats()[4],0)
}
console.log(timed?'timed':'checked',N,rounds,trials.length)

}else if(process.argv.includes('--tail')){
const timed=process.argv.includes('--bench')
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)

// Pin local Three and expose only the two internal functions used in this test.
const lib=fs.readFileSync(process.argv[3],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(lib)+'\0'+lib).digest('hex'),'b478f5709ec3c218cb21d02422be410229e07c4e')
const T={}
Function('module','exports',lib.replace('t.REVISION=', 't.attributesForTest=_r,t.bindingForTest=Tr,t.REVISION='))({exports:T},T)
assert.equal(T.REVISION,'159')
const clip=lib.match(/const t=void 0!==n\._maxInstanceCount\?n\._maxInstanceCount:1\/0,e=Math.min\(n.instanceCount,t\)/)[0]
const count=Function('n',clip+';return e')
const names=['iA','iB','iC','iD','iP','iQ','iT']
const attrs=Object.fromEntries(names.map((k,i)=>[k,{location:i,locationSize:1}]))
const prog={id:31,getAttributes:()=>attrs}
const noop=()=>{}
function device(){
 let active,vao,bytes=0,peak=0,calls=0,alloc=0,tx=0,ptr=0
 const gl={FLOAT:5126,INT:5124,UNSIGNED_INT:5125,ARRAY_BUFFER:34962,MAX_VERTEX_ATTRIBS:34921,
  getParameter:()=>16,createVertexArray:()=>[],bindVertexArray(v){vao=v},deleteVertexArray:noop,
  enableVertexAttribArray:noop,disableVertexAttribArray:noop,vertexAttribDivisor:noop,
  createBuffer:()=>({}),bindBuffer(t,b){active=b},
  deleteBuffer(b){bytes-=b.data.byteLength;b.data=null},
  bufferData(t,v){active.data=new Uint8Array(v.byteLength);active.data.set(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))
    bytes+=v.byteLength;peak=Math.max(peak,bytes);alloc++;tx+=v.byteLength;calls++},
  bufferSubData(t,off,v,start=0,len=0){
    const n=(len||v.length-start)*4
    active.data.set(new Uint8Array(v.buffer,v.byteOffset+start*4,n),off)
    tx+=n;calls++
  },
  vertexAttribPointer(i,size,type,norm,stride,offset){
   assert(type===5126&&stride===size*4&&offset===0)
   vao[i]=active;ptr++
  }}
 const cap={isWebGL2:true},a=T.attributesForTest(gl,cap),b=T.bindingForTest(gl,{},a,cap)
 function draw(g,n){
   for(const x of Object.values(g.attributes))a.update(x,gl.ARRAY_BUFFER)
   g.instanceCount=n
   b.setup({}, {},prog,g,null)
   return count(g)
 }
 function drop(g){
  b.releaseStatesOfGeometry(g)
  for(const x of Object.values(g.attributes))a.remove(x)
 }
 return {draw,drop,read:k=>vao[k].data,stats:()=>[tx,calls,alloc,ptr,bytes,peak]}
}
function testCaps(){
 const dev=device(),g=new T.InstancedBufferGeometry()
 const make=n=>new T.InstancedBufferAttribute(new Float32Array(n*4),4)
 g.setAttribute('iA',make(8))
 assert.equal(dev.draw(g,8),8)
 const old=g.attributes.iA
 old.array=new Float32Array(12*4);old.needsUpdate=true
 assert.throws(()=>dev.draw(g,12),e=>{console.log('resize',e.message);return /Resizing/.test(e.message)})
 dev.drop(g);g.setAttribute('iA',make(12))
 const n=dev.draw(g,12);console.log('replaced attribute without resetting geometry cap',n,'requested',12);assert.equal(n,8)
 dev.drop(g)
 const fresh=new T.InstancedBufferGeometry()
 fresh.setAttribute('iA',make(12))
 assert.equal(dev.draw(fresh,12),12);dev.drop(fresh);assert.equal(dev.stats()[4],0)
 console.log('fresh geometry',12)
}
testCaps()

const level=Number(process.argv[4]??2)
assert([0,1,2].includes(level))
const N=[6000,15000,56000][level],reverse=process.argv.includes('--reverse')
const stress=process.argv.includes('--stress'),bad=process.argv.includes('--bad'),bounded=true
const plain=process.argv.includes('--plain')
const fuzz=process.argv.includes('--fuzz')
const shift=process.argv.includes('--shift'),wrong=process.argv.includes('--wrong')
const swing=process.argv.includes('--swing')
const mode='guard'
const widths=[4,4,4,4,4,4,1]
const array=()=>widths.map(w=>new Uint32Array(N*w))
const S=array(),B=new Float32Array(S[1].buffer),D=new Float32Array(S[3].buffer)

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

const bits=new Uint32Array(Math.ceil(N/32))
const liveBits=new Uint32Array(bits.length)
const starts=new Int32Array(769),ends=new Int32Array(769),plan=new Int32Array(3*769),full=new Int32Array(2*Math.ceil(N*9/16)+128)
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}


function page(off,N,adaptive,pad){
 const S2=S.map((a,k)=>a.subarray(off*widths[k],(off+N)*widths[k]))
 const b=new Float32Array(S2[1].buffer,S2[1].byteOffset,N*4),d=new Float32Array(S2[3].buffer,S2[3].byteOffset,N*4)
 const W=Math.ceil(N/32),struct=bits.subarray(off>>>5,(off>>>5)+W),motion=liveBits.subarray(off>>>5,(off>>>5)+W)
 return kernel(off,N,adaptive,pad,S2,b,d,struct,motion,W)
}
// Single backing store per attribute across all pages. No tail padding.
// Only the unused part of a presentation view may overlap the next page.
const poolRecords=2*Math.ceil(N*9/16)
const arena=widths.map(w=>new Uint32Array(poolRecords*w))
function kernel(off,N,adaptive,pad,S,B,D,bits,liveBits,W){
const cap=2*(Math.ceil(N*9/16)+pad)
const origin=off*9/8
assert(Number.isInteger(origin)&&pad===0&&origin+cap<=poolRecords)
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

function alloc(){
 return {mask:[new Uint32Array(W),new Uint32Array(W)],pre:[new Uint16Array(W+1),new Uint16Array(W+1)],lastA:0,lastB:cap/2,id:new Int32Array(cap).fill(-1),
   A:widths.map((w,k)=>arena[k].subarray(origin*w,(origin+cap)*w)),rows:[]}
}
const state=alloc()
state.split=cap/2
let bypass=false
const localLo=[0,0],localHi=[0,0],onlyLo=[0,0],onlyHi=[0,0]
const staticLo=[0,0],staticHi=[0,0],dynLo=[0,0],dynHi=[0,0]
const mirror=widths.map(w=>new Uint32Array(cap*w).fill(0xdeadbeef))
function step(f,row){
 const limit=768,events=ranges(starts,ends,limit)
 let rebuild=!f||events>limit||bypass
 let a=0,b=0
 // Exact capacity preflight, no movement until both counts are known.
 if(rebuild){
  for(let i=0;i<N;i++)if(D[4*i]>0){
   const w=B[4*i+3]
   if(!(w<.5))a++
   if(!(w>.5))b++
  }
 }else{
  a=state.lastA;b=state.lastB-state.split
  for(let j=0;j<events;j++)for(let i=starts[j];i<ends[j];i++){
   const k=i>>>5,bit=1<<(i&31)
   if(state.mask[0][k]&bit)a--
   if(state.mask[1][k]&bit)b--
   if(D[i*4]>0){
    const w=B[i*4+3]
    if(!(w<.5))a++
    if(!(w>.5))b++
   }
  }
 }
 const prev=state.split
 if(a>state.split||b>cap-state.split){
  if(!adaptive||a+b>cap){
   bypass=true;row[9]++
   row[5]+=2;row[6]+=2*N;row[7]+=100*N;row[8]+=7
   return
  }
  state.split=a+((cap-a-b)>>>1)
  row[10]++;if(adaptive!==2)rebuild=true
 }
 if(bypass){row[11]++;if(bad&&off===0&&N===unit&&!adaptive&&f===4)rebuild=false}
 bypass=false
 if(rebuild){state.lastA=0;state.lastB=state.split;row[12]++}
 const {id,A,lastA,lastB}=state
 let nf=0,nd=0,moved=0,slides=0
 // Move the right class out of the way before the left class grows.
 for(let turn=0;turn<2;turn++){
  const c=!wrong&&state.split>prev?1-turn:turn
  const mask=state.mask[c],pre=state.pre[c],base=c?state.split:0,end=c?lastB:lastA
  const stop=c?cap:state.split
  let ll=cap,lh=0
  let lo=cap,hi=0,loD=cap,hiD=0
  function active(i){
   const v=B[i*4+3]
   return D[i*4]>0&&!(c?v>.5:v<.5)
  }
  if(rebuild){
   mask.fill(0)
   for(let i=0;i<N;i++)if(active(i))mask[i>>>5]|=1<<(i&31)
  }else if(events){
   let m=0,last=c?prev:0,d=base-last
   // Compute all old ranks before mutating either membership or prefix.
   for(let p=0;p<=events;p++){
    const l=p<events?starts[p]:N,x=rank(mask,pre,l)
    // A class-local destination changes when its local rank changes,
    // even if its absolute index did not move in the shared CPU array.
    if(d!==(c?base-prev:0)&&x>last){ll=Math.min(ll,last+d);lh=Math.max(lh,x+d)}
    if(d&&x>last){plan[m++]=last;plan[m++]=x;plan[m++]=d}
    if(p<events){
     last=rank(mask,pre,ends[p])
     d-=last-x
     for(let i=l;i<ends[p];i++)if(active(i))d++
    }
   }
   assert(end+d<=stop)
   function slide(l,r,d){
    lo=Math.min(lo,l+d);hi=Math.max(hi,r+d)
    id.copyWithin(l+d,l,r)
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
  assert(next<=stop)
  if(rebuild){lo=base;hi=next}
  if(rebuild){
   let out=base
   for(let i=0;i<N;i++)if(active(i)){id[out]=i;full[nf++]=out++}
  }else{
   for(let p=0;p<events;p++){
    let out=rank(mask,pre,starts[p])
    ll=Math.min(ll,out);lo=Math.min(lo,out)
    for(let i=starts[p];i<ends[p];i++)if(active(i)){id[out]=i;full[nf++]=out++}
    lh=Math.max(lh,out);hi=Math.max(hi,out)
   }
    for(let w=0;w<W;w++){
     const members=mask[w]
     let x=members&liveBits[w]&~bits[w]
     while(x){
      const bit=x&-x
      const j=pre[w]+pop(members&(bit-1))
      loD=Math.min(loD,j);hiD=Math.max(hiD,j+1)
      nd++
       const i=w*32+31-Math.clz32(bit),x4=4*i,y4=4*j
       for(let k=4;k<6;k++){
        const u=S[k],v=A[k]
        v[y4]=u[x4];v[y4+1]=u[x4+1];v[y4+2]=u[x4+2];v[y4+3]=u[x4+3]
       }
       A[6][j]=S[6][i]
      x&=x-1
     }
    }
  }
  id.fill(-1,next,end)
  if(c)state.lastB=next;else state.lastA=next

  localLo[c]=rebuild?base:ll;localHi[c]=rebuild?next:lh
  onlyLo[c]=loD;onlyHi[c]=hiD
  staticLo[c]=lo;staticHi[c]=hi
  dynLo[c]=Math.min(lo,loD);dynHi[c]=Math.max(hi,hiD)
  if(next>base){row[5]++;row[6]+=next-base}
  if(hi>lo){row[7]+=(hi-lo)*64;row[8]+=4}
  if(dynHi[c]>dynLo[c]){row[7]+=(dynHi[c]-dynLo[c])*36;row[8]+=3}
 }
 assert(nf<=cap&&nd<=cap)
 copy(full,nf,0)
 row[1]+=nf;row[2]+=nd;row[3]+=moved;row[4]+=slides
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
// Mirror only modeled dirty intervals. Raw bypass uses both shader filters.
function verify(c,pos){
 const {id,A,split,lastA,lastB}=state
 if(bypass){
  for(let i=0;i<N;i++){
   if(D[i*4]<=0||(c?B[i*4+3]>.5:B[i*4+3]<.5))continue
   assert.equal(ids[c][pos],off+i)
   for(let k=0;k<7;k++){
    const w=widths[k]
    for(let j=0;j<w;j++)assert.equal(S[k][w*i+j],ref[c][k][w*pos+j])
   }
   pos++
  }
  return pos
 }
 const base=c?split:0,end=c?lastB:lastA
 for(let j=base;j<end;j++)assert.equal(off+id[j],ids[c][pos+j-base])
 for(let k=0;k<7;k++){
  const w=widths[k],lo=k<4?staticLo[c]:dynLo[c],hi=k<4?staticHi[c]:dynHi[c]
  if(lo<hi){
   assert(lo>=base&&hi<=end)
   mirror[k].set(A[k].subarray(lo*w,hi*w),lo*w)
  }
  const want=Buffer.from(ref[c][k].buffer,pos*w*4,(end-base)*w*4)
  for(const arr of [A,mirror])assert(Buffer.from(arr[k].buffer,arr[k].byteOffset+base*w*4,(end-base)*w*4).equals(want),'attribute '+k)
 }
 return pos+end-base
}
// Two independent devices per strategy and cadence would hide VAO state errors.
// Instead all pages and both classes of one policy share one device.
function receiver(dev,policy,c,period){
 let g=null,base0=-1,size=0,draws=0
 let minS=N,maxS=0,minD=N,maxD=0,force=true
 function skip(){force=true}
 function dispose(){if(g)dev.drop(g);g=null}
 function present(f,totals){
  if(bypass){skip();return}
  const base=c?state.split:0,len=(c?state.lastB:state.lastA)-base
  const extent=c?cap-state.split:state.split
  const change=base0!==base
  const exact=policy==='view',tight=policy==='tight',slide=tight||policy==='pool'
  const room=(tight?cap:poolRecords-origin+(process.argv.includes('--unsafe')?1024:0))-base
  if(policy==='last'){minS=N;maxS=0;minD=N;maxD=0}
  if(policy==='refresh'&&change)force=true
  const rel=policy!=='absolute'&&policy!=='view'
  const l=(rel?localLo[c]:staticLo[c])-base,h=(rel?localHi[c]:staticHi[c])-base
  if(h>l){
   minS=Math.min(minS,l);maxS=Math.max(maxS,h)
   minD=Math.min(minD,l);maxD=Math.max(maxD,h)
  }
  if(onlyHi[c]>onlyLo[c]){
   minD=Math.min(minD,onlyLo[c]-base);maxD=Math.max(maxD,onlyHi[c]-base)
  }
  if(f!==0&&f!==rounds-1&&(f+c+off/unit)%period!==0)return
  if(!len)return
  const fresh=!g||(exact?(change||size!==extent):len>size||(slide&&size>room))
  if(fresh){
   dispose()
   size=exact?extent:Math.min(slide?room:N,N,Math.ceil(len/256)*256)
   g=new T.InstancedBufferGeometry()
   for(let k=0;k<7;k++){
    const w=widths[k]
    const v=(exact||slide)?new Float32Array(state.A[k].buffer,state.A[k].byteOffset+base*4*w,size*w):new Float32Array(size*w)
    const a=new T.InstancedBufferAttribute(v,w).setUsage(T.DynamicDrawUsage)
    if(!slide&&!exact)a.words=new Uint32Array(v.buffer,v.byteOffset,v.length)
    g.setAttribute(names[k],a)
   }
   force=true
  }
  assert(len<=size&&base+len<=cap)
  if(slide&&change&&!fresh){
   for(let k=0;k<7;k++){
    const w=widths[k],a=g.attributes[names[k]]
    const movedView=new Float32Array(state.A[k].buffer,state.A[k].byteOffset+base*4*w,size*w)
    assert.equal(a.array.length,movedView.length)
    a.array=movedView
    totals[3]++
   }
  }
  if(force){minS=minD=0;maxS=maxD=len}
  for(let k=0;k<7;k++){
   const lo=k<4?minS:minD,hi=Math.min(len,k<4?maxS:maxD)
   if(hi<=lo)continue
   const w=widths[k],a=g.attributes[names[k]]
   if(!exact&&!slide){
    a.words.set(state.A[k].subarray((lo+base)*w,(hi+base)*w),lo*w)
    totals[0]+=(hi-lo)*w*4
   }
   if(!fresh){
    a._updateRange.offset=lo*w;a._updateRange.count=(hi-lo)*w
    a.needsUpdate=true
   }
  }
  assert.equal(dev.draw(g,len),len)
  if(!timed)for(let k=0;k<7;k++){
   const w=widths[k],n=len*w*4
   const got=Buffer.from(dev.read(k).buffer,0,n)
   const want=Buffer.from(state.A[k].buffer,state.A[k].byteOffset+base*w*4,n)
   if(!got.equals(want)){
    if(policy==='absolute'||policy==='last'){
     console.log('negative',policy,'frame',f,'page',off,'class',c,'attribute',names[k],'oldBase',base0,'newBase',base)
     process.exit(0)
    }
    throw Error(JSON.stringify({policy,f,off,c,k,base,base0,len,minS,maxS,minD,maxD}))
   }
  }
  totals[1]++
  totals[2]+=len
  minS=minD=N;maxS=maxD=0;force=false;base0=base
 }
 return {present,dispose}
}
return {step,verify,receiver}
}

// Source-only replay. No renderer or external dependencies.
const L=src.split('\n'),part=(i,j)=>L.slice(i-1,j).join('\n')
const declare=[[3,98],[243,354],[411,615],[646,659],[721,851],[902,962],[978,996],[1056,1060],[1243,1251],[2388,2388],[2414,2438],[2754,2754]].map(x=>part(...x)).join('\n')
let init=declare.replace('used = Math.max(used, n + 1);','$& fullMark(n);')
 .replace('Bd.at.iD.array[n * 4] = 0;', '$& fullMark(n);')
 .replace('Bd.tm.array[n] = t;', '$& changed(n);')
 .replace('A[k * 4 + 3] = 2;', '$& changed(k);')
if(mode==='event')init=init.replaceAll('ST[n] = 3;', '$& changed(n);')
let scatter=part(2885,2926)
let note=mode==='raw'?'':mode==='all'?'changed(i);':'if(ST[i]!==3)changed(i);'
if(mode==='guard')note='changed(i);'
if(mode==='guard')scatter=scatter.replace('P[a] = X[b];',`
 if(ST[i]===3&&p[a]===x[b]&&p[a+1]===x[b+1]&&p[a+2]===x[b+2]&&
 r[a]===q[a]&&r[a+1]===q[a+1]&&r[a+2]===q[a+2]&&r[a+3]===q[a+3])continue;
 P[a] = X[b];`)
scatter=scatter.replace('R[a + 3] = Q[a + 3];','$& '+note)
const source=init+`
 const x=new Uint32Array(X.buffer),q=new Uint32Array(Q.buffer),p=S[4],r=S[5]
 const att=i=>({array:new Float32Array(S[i].buffer),_updateRange:{}})
 Bd.at=Object.fromEntries(['iA','iB','iC','iD','iP','iQ'].map((k,j)=>[k,att(j)]))
 Bd.tm=att(6);Bd.tm.array.fill(-1e4);Bd.m=[{geometry:{}},{geometry:{}}]
 Bd.where=()=>null;Bd.lamps=()=>{}
 return {Bd,X,Q,ST,TY,act,loosen,kill,settle,mid,queueCrack,unqueueCrack,draw(){${scatter}},size(){return used}}
}`
let seed=347
const math=Object.create(Math)
math.random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32
const G={level,t:0,cam:{position:{x:0,y:10,z:0}}}
const V3=()=>({set(x,y,z){Object.assign(this,{x,y,z});return this}})
function hashI(i,j,k=0){
 let n=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(k|0,974634777)
 n=Math.imul(n^(n>>>13),1274126177)
 n=Math.imul(n^(n>>>15),2246822519)
 return ((n^(n>>>16))>>>0)/4294967296
}
const nop=()=>{}
const env={G,GY:4,HX:-8192,HS:16384,City:{shaders:{},grid:[],forget:nop,mark:nop},Rf:{drop:nop},
 Sh:{k:{}},Of:{room:()=>[]},Gd:{on:false},V3,hashI,Math:math,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),mix:(a,b,t)=>a+(b-a)*t,
 S,fullMark(i){bits[i>>>5]|=1<<(i&31)},changed(i){liveBits[i>>>5]|=1<<(i&31)}}
const sim=Function(...Object.keys(env),source)(...Object.values(env))
const {Bd,X,Q,ST,TY,act,mid,loosen,kill,settle}=sim
const jobs=[],standing=[]
function build(){
 let counts=[0,0]
 for(let k=0;Math.min(...counts)<N*.115;k++){
  const h=+(counts[1]<counts[0]),side=h?16:26
  const r={A:new Float32Array([k%12*26,Math.floor(k/12)*26,side,side]),B:new Float32Array([h?8.7:30,.25,.381,h?0:1]),Y:[4]}
  const T=Bd.smash([0,0,0,0,0,0,0,r,0],{y:8})
  assert(T&&T.left===T.cs.length);counts[h]+=T.left
  for(let i=0;i<T.cs.length;i++)jobs.push([T,i])
  assert(k<1000)
 }
 for(let j=jobs.length-1;j>0;j--){
  const k=Math.floor(math.random()*(j+1));[jobs[k],jobs[j]]=[jobs[j],jobs[k]]
 }
}
build()
let ix=0,waiting=[],flight=[],rest=[],opens=0,holes=0
function expand(){
 const [T,c]=jobs[ix++]
 if(!Bd.open(T,c))return
 const E=T.el.get(c)
 opens++
 for(const n of E.e)standing.push(n)
}
function advance(f){
 G.t=f/60
 if(!f)while(sim.size()<N*.72&&ix<jobs.length)expand()
 if(f===1){
  // Trigger the real wall/column edits and internal holes after expansion.
  for(const T of Bd.L){
   const p=mid(T,Math.floor(T.cs.length/2),V3())
   Bd.stage(T,p,3,{x:p.x+5,z:p.z})
  }
  const unique=[...new Set(standing)].filter(n=>ST[n]===1)
  for(let j=0;j<unique.length;j++){
   const n=unique[j]
   if(j%4===0)continue
   waiting.push(n)
  }
 }
 if(f>=1&&f<=16){
  const quota=bounded?Math.ceil(waiting.length/(17-f)):waiting.length
  for(let i=0;i<quota;i++){const n=waiting.pop();loosen(n,1,-1,0,1);flight.push(n)}
 }
 if(f>=2&&f<=21){
  const count=Math.ceil(flight.length/(bounded?Math.min(3,22-f):22-f))
  for(let j=0;j<count;j++){
   const n=flight.pop()
   X[n*3+1]=4.5
   if(j%9===0)sim.queueCrack(n)
   settle(n);rest.push(n)
   sim.unqueueCrack(n)
  }
 }
 if(f>=22&&f<110){
  // Reuse freed holes through the real allocator.
  for(let j=0;j<Math.ceil(N/3500)&&rest.length;j++){
   const n=rest.pop();kill(n);holes++
  }
  if(f%4===0&&ix<jobs.length)expand()
  for(let j=0;j<Math.floor(N/300)&&rest.length;j++){
   const n=rest.pop();loosen(n,1,-1,0,1);flight.push(n)
  }
  while(flight.length>Math.floor(N/60)){
   const n=flight.shift();X[n*3]+=0.125;settle(n);rest.unshift(n)
  }
 }
 for(const n of flight){X[n*3]+=0.03125;Q[n*4+1]=f/256;Q[n*4+3]=Math.sqrt(1-(f/256)**2)}
 // Scripted pose stream with explicit refresh, no integration or act budget.
 act.length=0;Bd.fin=1;Bd.dirty=0
}
const layouts=[]
function layout(size,adaptive,pad=0){
 const pages=[]
 for(let i=0;i<N;i+=size)pages.push(page(i,Math.min(size,N-i),adaptive,pad))
 layouts.push({name:size+(adaptive===2?'s':adaptive?'a':'f')+(pad?'+'+pad:''),pages,rows:[]})
}
const unit=[1024,2048,8192][level]
layout(unit,2)
const negative=process.argv.includes('--absolute')?'absolute':process.argv.includes('--last')?'last':''
const policies=negative?[[negative,negative==='last'?4:1]]:[['view',1],['pool',1],['tight',1],['relative',1],['view',4],['pool',4],['tight',4],['relative',4]]
if(timed)assert(!negative)
const trials=policies.filter(([,p])=>!timed||p===1).map(([policy,period])=>{
 const dev=device(),totals=[0,0,0,0],rows=[]
 const clients=layouts[0].pages.flatMap(p=>[0,1].map(c=>p.receiver(dev,policy,c,period)))
 return {policy,period,dev,totals,clients,rows,us:[]}
})
function check(o,cnt){
 for(let c=0;c<2;c++){
  let p=0
  for(const a of o.pages)p=a.verify(c,p)
  assert.equal(p,cnt[c])
 }
}
const times=[]
const rounds=swing?240:stress?16:132
function forced(f){
 // Page 0: nearly full, one over class quota, two over total, and back.
 const m=Math.ceil(unit*9/16)
 if([0,1,2,4,7,9,11,13].includes(f)){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[i*4+3]=i<([1,2,4].includes(f)?m+(f===2?3:1):unit/2)?1:0
   if(f===7||f===9||f===11){
    const dual=unit/8+(f===7?0:f===9?2:4)
    B[i*4+3]=i<dual?.5:(i-dual)%2
   }
   bits[i>>>5]|=1<<(i&31)
  }
 }
 if(f===3||f===10){
  S[4][7]^=777
  liveBits[0]|=2
 }
 if(f===4||f===13){
  // Recover exactly the previous layout without re-reporting unchanged slots 0 and 1.
  bits[0]&=~3
  for(let i=0;i<unit;i++)B[i*4+3]=i<unit/2?1:0
  if(f===13)for(let i=0;i<unit;i++)B[i*4+3]=i<unit/8?.5:(i-unit/8)%2
 }
}
// Oscillating class demand near the joint capacity, across the first page.
// Leave exactly 1/8 of page slots in both classes (Float32 rounding).
function oscillate(f){
 const start=Math.floor((N-1)/unit)*unit
 const length=N-start
 assert(start%32===0 && length<unit)
 return tailFrame(f,length,D.subarray(4*start),B.subarray(4*start),
  bits.subarray(start/32),S[4].subarray(4*start),liveBits.subarray(start/32))
}
function tailFrame(f,unit,D,B,bits,P,liveBits){
 const dual=plain?0:unit>>>3,center=(unit+dual)>>>1
 if(f===0){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[4*i+3]=i<dual?.5+2**-27:i<center?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 const delta=(plain?(unit>>>4):0)+[1,8,32,33,64][Math.floor(f/48)]
 const l=center-delta,r=center+delta
 for(let i=l;i<r;i++){
  B[4*i+3]=(f&1)?0:1
  bits[i>>>5]|=1<<(i&31)
 }
 // prevent carryover on transitions and keep inactive indices stationary
 if(!(f%48)){
  for(let i=center-(unit>>>4)-64;i<center+(unit>>>4)+64;i++){
   B[i*4+3]=i<center+delta?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 for(let j=0;j<16;j++){
  const i=(j*29+3)%(unit>>>3)
  P[i*4]=f+j
  liveBits[i>>>5]|=1<<(i&31)
 }
}
// High occupancy variation, includes class flips, holes, two-class records,
// word edges, source page boundaries and the final partial page.
function fuzzFrame(f){
 let z=(f+1)*747
 const rnd=()=> (z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296
 for(let base=0;base<N;base+=unit){
  const len=Math.min(unit,N-base),block=(f+(base/unit)*7)%61
  const n=block===0?len:block===18?Math.floor(len*.4):block===33?Math.floor(len*.25):9
  for(let k=0;k<n;k++){
   const i=base+(n===len?k:k<5?[0,31,32,len-2,len-1][k]:Math.floor(rnd()*len))
   D[4*i]=block===50||rnd()<.015?0:1
   B[4*i+3]=rnd()<(block<18?.04:block<33?.83:.003)?.5:+(rnd()<(block%6<3?.96:.03))
   S[0][4*i]=f*100000+i
   bits[i>>>5]|=1<<(i&31)
  }
  for(let k=0;k<20;k++){
   const i=base+Math.floor(rnd()*len)
   S[5][4*i]=i+f
   liveBits[i>>>5]|=1<<(i&31)
  }
 }
}
for(let f=0;f<rounds;f++){
 if((!stress&&!swing&&!fuzz)||f===0)advance(f)
 const s=performance.now()
 if((!stress&&!swing&&!fuzz)||!f)sim.draw()
 times.push(Math.round((performance.now()-s)*1000))
 if(fuzz)fuzzFrame(f);else if(swing)oscillate(f);else if(stress)forced(f)
 for(let j=0;j<layouts.length;j++){
  const o=layouts[(f+(reverse?layouts.length-1-j:j))%layouts.length]
  const row=Array(13).fill(0),t=performance.now()
  for(const a of o.pages)a.step(f,row)
  row[0]=Math.round((performance.now()-t)*1000)
  o.rows.push(row)
 }
 const cnt=timed?null:reference()
 for(const o of layouts){
  if(!timed)check(o,cnt)
  for(let j=0;j<trials.length;j++){
   const v=trials[(f+(reverse?trials.length-1-j:j))%trials.length]
   const before=v.dev.stats(),t=v.totals.slice()
   const begin=performance.now()
   for(const x of v.clients)x.present(f,v.totals)
   v.us.push(Math.round((performance.now()-begin)*1000))
   const end=v.dev.stats()
   v.rows.push([...end.map((n,i)=>i<4?n-before[i]:n),...v.totals.map((n,i)=>n-t[i]),o.rows.at(-1)[9],o.rows.at(-1)[10]])
  }
 }
 bits.fill(0);liveBits.fill(0)
}
assert(!negative)
for(const v of trials){
 const {rows,policy,period}=v
 if(timed)console.log('microseconds',policy,JSON.stringify(v.us))
 else console.log('raw',policy,period,JSON.stringify(rows))
 for(const [lo,hi] of [[0,rounds],...(swing?[[8,48],[200,240]]:stress?[]:[[22,110],[110,132]])]){
  const r=rows.slice(lo,hi)
  const stats=r.reduce((a,b)=>b.map((x,i)=>i===4||i===5?Math.max(a[i],x):a[i]+x),Array(12).fill(0))
  console.log('total',N,policy,period,lo,hi,...stats)
 }
 for(const x of v.clients)x.dispose()
 assert.equal(v.dev.stats()[4],0)
}
console.log(timed?'timed':'checked',N,rounds,trials.length)

}else if(process.argv.includes('--shadow')){
const timed=process.argv.includes('--bench')
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)

// Pin local Three and expose only the two internal functions used in this test.
const lib=fs.readFileSync(process.argv[3],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(lib)+'\0'+lib).digest('hex'),'b478f5709ec3c218cb21d02422be410229e07c4e')
const T={}
Function('module','exports',lib.replace('t.REVISION=', 't.attributesForTest=_r,t.bindingForTest=Tr,t.REVISION='))({exports:T},T)
assert.equal(T.REVISION,'159')
const clip=lib.match(/const t=void 0!==n\._maxInstanceCount\?n\._maxInstanceCount:1\/0,e=Math.min\(n.instanceCount,t\)/)[0]
const count=Function('n',clip+';return e')
const names=['iA','iB','iC','iD','iP','iQ','iT']
const attrs=Object.fromEntries(names.map((k,i)=>[k,{location:i,locationSize:1}]))
const prog={id:31,getAttributes:()=>attrs}
const noop=()=>{}
function device(){
 let active,vao,bytes=0,peak=0,calls=0,alloc=0,tx=0,ptr=0
 const gl={FLOAT:5126,INT:5124,UNSIGNED_INT:5125,ARRAY_BUFFER:34962,MAX_VERTEX_ATTRIBS:34921,
  getParameter:()=>16,createVertexArray:()=>[],bindVertexArray(v){vao=v},deleteVertexArray:noop,
  enableVertexAttribArray:noop,disableVertexAttribArray:noop,vertexAttribDivisor:noop,
  createBuffer:()=>({}),bindBuffer(t,b){active=b},
  deleteBuffer(b){bytes-=b.data.byteLength;b.data=null},
  bufferData(t,v){active.data=new Uint8Array(v.byteLength);active.data.set(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))
    bytes+=v.byteLength;peak=Math.max(peak,bytes);alloc++;tx+=v.byteLength;calls++},
  bufferSubData(t,off,v,start=0,len=0){
    const n=(len||v.length-start)*4
    active.data.set(new Uint8Array(v.buffer,v.byteOffset+start*4,n),off)
    tx+=n;calls++
  },
  vertexAttribPointer(i,size,type,norm,stride,offset){
   assert(type===5126&&stride===size*4&&offset===0)
   vao[i]=active;ptr++
  }}
 const cap={isWebGL2:true},a=T.attributesForTest(gl,cap),b=T.bindingForTest(gl,{},a,cap)
 function draw(g,n){
   for(const x of Object.values(g.attributes))a.update(x,gl.ARRAY_BUFFER)
   g.instanceCount=n
   b.setup({}, {},prog,g,null)
   return count(g)
 }
 function drop(g){
  b.releaseStatesOfGeometry(g)
  for(const x of Object.values(g.attributes))a.remove(x)
 }
 return {draw,drop,read:k=>vao[k].data,stats:()=>[tx,calls,alloc,ptr,bytes,peak]}
}
function testCaps(){
 const dev=device(),g=new T.InstancedBufferGeometry()
 const make=n=>new T.InstancedBufferAttribute(new Float32Array(n*4),4)
 g.setAttribute('iA',make(8))
 assert.equal(dev.draw(g,8),8)
 const old=g.attributes.iA
 old.array=new Float32Array(12*4);old.needsUpdate=true
 assert.throws(()=>dev.draw(g,12),e=>{console.log('resize',e.message);return /Resizing/.test(e.message)})
 dev.drop(g);g.setAttribute('iA',make(12))
 const n=dev.draw(g,12);console.log('replaced attribute without resetting geometry cap',n,'requested',12);assert.equal(n,8)
 dev.drop(g)
 const fresh=new T.InstancedBufferGeometry()
 fresh.setAttribute('iA',make(12))
 assert.equal(dev.draw(fresh,12),12);dev.drop(fresh);assert.equal(dev.stats()[4],0)
 console.log('fresh geometry',12)
}
testCaps()

const level=Number(process.argv[4]??2)
assert([0,1,2].includes(level))
const N=[6000,15000,56000][level],reverse=process.argv.includes('--reverse')
const stress=process.argv.includes('--stress'),bad=process.argv.includes('--bad'),bounded=true
const plain=process.argv.includes('--plain')
const fuzz=process.argv.includes('--fuzz')
const shift=process.argv.includes('--shift'),wrong=process.argv.includes('--wrong')
const swing=process.argv.includes('--swing')
const mode='guard'
const widths=[4,4,4,4,4,4,1]
const array=()=>widths.map(w=>new Uint32Array(N*w))
const S=array(),B=new Float32Array(S[1].buffer),D=new Float32Array(S[3].buffer)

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

const bits=new Uint32Array(Math.ceil(N/32))
const liveBits=new Uint32Array(bits.length)
const starts=new Int32Array(769),ends=new Int32Array(769),plan=new Int32Array(3*769),full=new Int32Array(2*Math.ceil(N*9/16)+128)
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}


function page(off,N,adaptive,pad){
 const S2=S.map((a,k)=>a.subarray(off*widths[k],(off+N)*widths[k]))
 const b=new Float32Array(S2[1].buffer,S2[1].byteOffset,N*4),d=new Float32Array(S2[3].buffer,S2[3].byteOffset,N*4)
 const W=Math.ceil(N/32),struct=bits.subarray(off>>>5,(off>>>5)+W),motion=liveBits.subarray(off>>>5,(off>>>5)+W)
 return kernel(off,N,adaptive,pad,S2,b,d,struct,motion,W)
}
// Single backing store per attribute across all pages. No tail padding.
// Only the unused part of a presentation view may overlap the next page.
const poolRecords=2*Math.ceil(N*9/16)+(process.argv.includes("--pad384")?384:0)
const arena=widths.map(w=>new Uint32Array(poolRecords*w))
function kernel(off,N,adaptive,pad,S,B,D,bits,liveBits,W){
const cap=2*(Math.ceil(N*9/16)+pad)
const origin=off*9/8
assert(Number.isInteger(origin)&&pad===0&&origin+cap<=poolRecords)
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

function alloc(){
 return {mask:[new Uint32Array(W),new Uint32Array(W)],pre:[new Uint16Array(W+1),new Uint16Array(W+1)],lastA:0,lastB:cap/2,id:new Int32Array(cap).fill(-1),
   A:widths.map((w,k)=>arena[k].subarray(origin*w,(origin+cap)*w)),rows:[]}
}
const state=alloc()
state.split=cap/2
let bypass=false
const localLo=[0,0],localHi=[0,0],onlyLo=[0,0],onlyHi=[0,0]
const staticLo=[0,0],staticHi=[0,0],dynLo=[0,0],dynHi=[0,0]
const mirror=widths.map(w=>new Uint32Array(cap*w).fill(0xdeadbeef))
function step(f,row){
 const limit=768,events=ranges(starts,ends,limit)
 let rebuild=!f||events>limit||bypass
 let a=0,b=0
 // Exact capacity preflight, no movement until both counts are known.
 if(rebuild){
  for(let i=0;i<N;i++)if(D[4*i]>0){
   const w=B[4*i+3]
   if(!(w<.5))a++
   if(!(w>.5))b++
  }
 }else{
  a=state.lastA;b=state.lastB-state.split
  for(let j=0;j<events;j++)for(let i=starts[j];i<ends[j];i++){
   const k=i>>>5,bit=1<<(i&31)
   if(state.mask[0][k]&bit)a--
   if(state.mask[1][k]&bit)b--
   if(D[i*4]>0){
    const w=B[i*4+3]
    if(!(w<.5))a++
    if(!(w>.5))b++
   }
  }
 }
 const prev=state.split
 if(a>state.split||b>cap-state.split){
  if(!adaptive||a+b>cap){
   bypass=true;row[9]++
   row[5]+=2;row[6]+=2*N;row[7]+=100*N;row[8]+=7
   return
  }
  state.split=a+((cap-a-b)>>>1)
  row[10]++;if(adaptive!==2)rebuild=true
 }
 if(bypass){row[11]++;if(bad&&off===0&&N===unit&&!adaptive&&f===4)rebuild=false}
 bypass=false
 if(rebuild){state.lastA=0;state.lastB=state.split;row[12]++}
 const {id,A,lastA,lastB}=state
 let nf=0,nd=0,moved=0,slides=0
 // Move the right class out of the way before the left class grows.
 for(let turn=0;turn<2;turn++){
  const c=!wrong&&state.split>prev?1-turn:turn
  const mask=state.mask[c],pre=state.pre[c],base=c?state.split:0,end=c?lastB:lastA
  const stop=c?cap:state.split
  let ll=cap,lh=0
  let lo=cap,hi=0,loD=cap,hiD=0
  function active(i){
   const v=B[i*4+3]
   return D[i*4]>0&&!(c?v>.5:v<.5)
  }
  if(rebuild){
   mask.fill(0)
   for(let i=0;i<N;i++)if(active(i))mask[i>>>5]|=1<<(i&31)
  }else if(events){
   let m=0,last=c?prev:0,d=base-last
   // Compute all old ranks before mutating either membership or prefix.
   for(let p=0;p<=events;p++){
    const l=p<events?starts[p]:N,x=rank(mask,pre,l)
    // A class-local destination changes when its local rank changes,
    // even if its absolute index did not move in the shared CPU array.
    if(d!==(c?base-prev:0)&&x>last){ll=Math.min(ll,last+d);lh=Math.max(lh,x+d)}
    if(d&&x>last){plan[m++]=last;plan[m++]=x;plan[m++]=d}
    if(p<events){
     last=rank(mask,pre,ends[p])
     d-=last-x
     for(let i=l;i<ends[p];i++)if(active(i))d++
    }
   }
   assert(end+d<=stop)
   function slide(l,r,d){
    lo=Math.min(lo,l+d);hi=Math.max(hi,r+d)
    id.copyWithin(l+d,l,r)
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
  assert(next<=stop)
  if(rebuild){lo=base;hi=next}
  if(rebuild){
   let out=base
   for(let i=0;i<N;i++)if(active(i)){id[out]=i;full[nf++]=out++}
  }else{
   for(let p=0;p<events;p++){
    let out=rank(mask,pre,starts[p])
    ll=Math.min(ll,out);lo=Math.min(lo,out)
    for(let i=starts[p];i<ends[p];i++)if(active(i)){id[out]=i;full[nf++]=out++}
    lh=Math.max(lh,out);hi=Math.max(hi,out)
   }
    for(let w=0;w<W;w++){
     const members=mask[w]
     let x=members&liveBits[w]&~bits[w]
     while(x){
      const bit=x&-x
      const j=pre[w]+pop(members&(bit-1))
      loD=Math.min(loD,j);hiD=Math.max(hiD,j+1)
      nd++
       const i=w*32+31-Math.clz32(bit),x4=4*i,y4=4*j
       for(let k=4;k<6;k++){
        const u=S[k],v=A[k]
        v[y4]=u[x4];v[y4+1]=u[x4+1];v[y4+2]=u[x4+2];v[y4+3]=u[x4+3]
       }
       A[6][j]=S[6][i]
      x&=x-1
     }
    }
  }
  id.fill(-1,next,end)
  if(c)state.lastB=next;else state.lastA=next

  localLo[c]=rebuild?base:ll;localHi[c]=rebuild?next:lh
  onlyLo[c]=loD;onlyHi[c]=hiD
  staticLo[c]=lo;staticHi[c]=hi
  dynLo[c]=Math.min(lo,loD);dynHi[c]=Math.max(hi,hiD)
  if(next>base){row[5]++;row[6]+=next-base}
  if(hi>lo){row[7]+=(hi-lo)*64;row[8]+=4}
  if(dynHi[c]>dynLo[c]){row[7]+=(dynHi[c]-dynLo[c])*36;row[8]+=3}
 }
 assert(nf<=cap&&nd<=cap)
 copy(full,nf,0)
 row[1]+=nf;row[2]+=nd;row[3]+=moved;row[4]+=slides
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
// Mirror only modeled dirty intervals. Raw bypass uses both shader filters.
function verify(c,pos){
 const {id,A,split,lastA,lastB}=state
 if(bypass){
  for(let i=0;i<N;i++){
   if(D[i*4]<=0||(c?B[i*4+3]>.5:B[i*4+3]<.5))continue
   assert.equal(ids[c][pos],off+i)
   for(let k=0;k<7;k++){
    const w=widths[k]
    for(let j=0;j<w;j++)assert.equal(S[k][w*i+j],ref[c][k][w*pos+j])
   }
   pos++
  }
  return pos
 }
 const base=c?split:0,end=c?lastB:lastA
 for(let j=base;j<end;j++)assert.equal(off+id[j],ids[c][pos+j-base])
 for(let k=0;k<7;k++){
  const w=widths[k],lo=k<4?staticLo[c]:dynLo[c],hi=k<4?staticHi[c]:dynHi[c]
  if(lo<hi){
   assert(lo>=base&&hi<=end)
   mirror[k].set(A[k].subarray(lo*w,hi*w),lo*w)
  }
  const want=Buffer.from(ref[c][k].buffer,pos*w*4,(end-base)*w*4)
  for(const arr of [A,mirror])assert(Buffer.from(arr[k].buffer,arr[k].byteOffset+base*w*4,(end-base)*w*4).equals(want),'attribute '+k)
 }
 return pos+end-base
}
// Two independent devices per strategy and cadence would hide VAO state errors.
// Instead all pages and both classes of one policy share one device.
function receiver(dev,policy,c,period){
 let g=null,base0=-1,size=0,draws=0
 let minS=N,maxS=0,minD=N,maxD=0,force=true
 function skip(){force=true}
 function dispose(){if(g)dev.drop(g);g=null}
 function present(f,totals){
  if(bypass){skip();return}
  const base=c?state.split:0,len=(c?state.lastB:state.lastA)-base
  const extent=c?cap-state.split:state.split
  const change=base0!==base
  const exact=policy==='view',tight=policy==='tight',slide=policy==='pool'||(policy==='hybrid'&&origin+cap<2*Math.ceil(N*9/16))
  const room=(tight?cap:poolRecords-origin+(process.argv.includes('--unsafe')?1024:0))-base
  if(policy==='last'){minS=N;maxS=0;minD=N;maxD=0}
  if(policy==='refresh'&&change)force=true
  const rel=policy!=='absolute'&&policy!=='view'
  const l=(rel?localLo[c]:staticLo[c])-base,h=(rel?localHi[c]:staticHi[c])-base
  if(h>l){
   minS=Math.min(minS,l);maxS=Math.max(maxS,h)
   minD=Math.min(minD,l);maxD=Math.max(maxD,h)
  }
  if(onlyHi[c]>onlyLo[c]){
   minD=Math.min(minD,onlyLo[c]-base);maxD=Math.max(maxD,onlyHi[c]-base)
  }
  if(f!==0&&f!==rounds-1&&(f+c+off/unit)%period!==0)return
  if(!len)return
  const fresh=!g||(exact?(change||size!==extent):len>size||(slide&&size>room))
  if(fresh){
   dispose()
   size=exact?extent:Math.min(slide?room:N,N,Math.ceil(len/256)*256)
   g=new T.InstancedBufferGeometry()
   for(let k=0;k<7;k++){
    const w=widths[k]
    const v=(exact||slide)?new Float32Array(state.A[k].buffer,state.A[k].byteOffset+base*4*w,size*w):new Float32Array(size*w)
    const a=new T.InstancedBufferAttribute(v,w).setUsage(T.DynamicDrawUsage)
    if(!slide&&!exact)a.words=new Uint32Array(v.buffer,v.byteOffset,v.length)
    g.setAttribute(names[k],a)
   }
   force=true
  }
  assert(len<=size&&base+len<=cap)
  if(slide&&change&&!fresh){
   for(let k=0;k<7;k++){
    const w=widths[k],a=g.attributes[names[k]]
    const movedView=new Float32Array(state.A[k].buffer,state.A[k].byteOffset+base*4*w,size*w)
    assert.equal(a.array.length,movedView.length)
    a.array=movedView
    totals[3]++
   }
  }
  if(force){minS=minD=0;maxS=maxD=len}
  for(let k=0;k<7;k++){
   const lo=k<4?minS:minD,hi=Math.min(len,k<4?maxS:maxD)
   if(hi<=lo)continue
   const w=widths[k],a=g.attributes[names[k]]
   if(!exact&&!slide){
    a.words.set(state.A[k].subarray((lo+base)*w,(hi+base)*w),lo*w)
    totals[0]+=(hi-lo)*w*4
   }
   if(!fresh){
    a._updateRange.offset=lo*w;a._updateRange.count=(hi-lo)*w
    a.needsUpdate=true
   }
  }
  assert.equal(dev.draw(g,len),len)
  if(!timed)for(let k=0;k<7;k++){
   const w=widths[k],n=len*w*4
   const got=Buffer.from(dev.read(k).buffer,0,n)
   const want=Buffer.from(state.A[k].buffer,state.A[k].byteOffset+base*w*4,n)
   if(!got.equals(want)){
    if(policy==='absolute'||policy==='last'){
     console.log('negative',policy,'frame',f,'page',off,'class',c,'attribute',names[k],'oldBase',base0,'newBase',base)
     process.exit(0)
    }
    throw Error(JSON.stringify({policy,f,off,c,k,base,base0,len,minS,maxS,minD,maxD}))
   }
  }
  totals[1]++
  totals[2]+=len
  minS=minD=N;maxS=maxD=0;force=false;base0=base
 }
 return {present,dispose}
}
return {step,verify,receiver}
}

// Source-only replay. No renderer or external dependencies.
const L=src.split('\n'),part=(i,j)=>L.slice(i-1,j).join('\n')
const declare=[[3,98],[243,354],[411,615],[646,659],[721,851],[902,962],[978,996],[1056,1060],[1243,1251],[2388,2388],[2414,2438],[2754,2754]].map(x=>part(...x)).join('\n')
let init=declare.replace('used = Math.max(used, n + 1);','$& fullMark(n);')
 .replace('Bd.at.iD.array[n * 4] = 0;', '$& fullMark(n);')
 .replace('Bd.tm.array[n] = t;', '$& changed(n);')
 .replace('A[k * 4 + 3] = 2;', '$& changed(k);')
if(mode==='event')init=init.replaceAll('ST[n] = 3;', '$& changed(n);')
let scatter=part(2885,2926)
let note=mode==='raw'?'':mode==='all'?'changed(i);':'if(ST[i]!==3)changed(i);'
if(mode==='guard')note='changed(i);'
if(mode==='guard')scatter=scatter.replace('P[a] = X[b];',`
 if(ST[i]===3&&p[a]===x[b]&&p[a+1]===x[b+1]&&p[a+2]===x[b+2]&&
 r[a]===q[a]&&r[a+1]===q[a+1]&&r[a+2]===q[a+2]&&r[a+3]===q[a+3])continue;
 P[a] = X[b];`)
scatter=scatter.replace('R[a + 3] = Q[a + 3];','$& '+note)
const source=init+`
 const x=new Uint32Array(X.buffer),q=new Uint32Array(Q.buffer),p=S[4],r=S[5]
 const att=i=>({array:new Float32Array(S[i].buffer),_updateRange:{}})
 Bd.at=Object.fromEntries(['iA','iB','iC','iD','iP','iQ'].map((k,j)=>[k,att(j)]))
 Bd.tm=att(6);Bd.tm.array.fill(-1e4);Bd.m=[{geometry:{}},{geometry:{}}]
 Bd.where=()=>null;Bd.lamps=()=>{}
 return {Bd,X,Q,ST,TY,act,loosen,kill,settle,mid,queueCrack,unqueueCrack,draw(){${scatter}},size(){return used}}
}`
let seed=347
const math=Object.create(Math)
math.random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32
const G={level,t:0,cam:{position:{x:0,y:10,z:0}}}
const V3=()=>({set(x,y,z){Object.assign(this,{x,y,z});return this}})
function hashI(i,j,k=0){
 let n=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(k|0,974634777)
 n=Math.imul(n^(n>>>13),1274126177)
 n=Math.imul(n^(n>>>15),2246822519)
 return ((n^(n>>>16))>>>0)/4294967296
}
const nop=()=>{}
const env={G,GY:4,HX:-8192,HS:16384,City:{shaders:{},grid:[],forget:nop,mark:nop},Rf:{drop:nop},
 Sh:{k:{}},Of:{room:()=>[]},Gd:{on:false},V3,hashI,Math:math,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),mix:(a,b,t)=>a+(b-a)*t,
 S,fullMark(i){bits[i>>>5]|=1<<(i&31)},changed(i){liveBits[i>>>5]|=1<<(i&31)}}
const sim=Function(...Object.keys(env),source)(...Object.values(env))
const {Bd,X,Q,ST,TY,act,mid,loosen,kill,settle}=sim
const jobs=[],standing=[]
function build(){
 let counts=[0,0]
 for(let k=0;Math.min(...counts)<N*.115;k++){
  const h=+(counts[1]<counts[0]),side=h?16:26
  const r={A:new Float32Array([k%12*26,Math.floor(k/12)*26,side,side]),B:new Float32Array([h?8.7:30,.25,.381,h?0:1]),Y:[4]}
  const T=Bd.smash([0,0,0,0,0,0,0,r,0],{y:8})
  assert(T&&T.left===T.cs.length);counts[h]+=T.left
  for(let i=0;i<T.cs.length;i++)jobs.push([T,i])
  assert(k<1000)
 }
 for(let j=jobs.length-1;j>0;j--){
  const k=Math.floor(math.random()*(j+1));[jobs[k],jobs[j]]=[jobs[j],jobs[k]]
 }
}
build()
let ix=0,waiting=[],flight=[],rest=[],opens=0,holes=0
function expand(){
 const [T,c]=jobs[ix++]
 if(!Bd.open(T,c))return
 const E=T.el.get(c)
 opens++
 for(const n of E.e)standing.push(n)
}
function advance(f){
 G.t=f/60
 if(!f)while(sim.size()<N*.72&&ix<jobs.length)expand()
 if(f===1){
  // Trigger the real wall/column edits and internal holes after expansion.
  for(const T of Bd.L){
   const p=mid(T,Math.floor(T.cs.length/2),V3())
   Bd.stage(T,p,3,{x:p.x+5,z:p.z})
  }
  const unique=[...new Set(standing)].filter(n=>ST[n]===1)
  for(let j=0;j<unique.length;j++){
   const n=unique[j]
   if(j%4===0)continue
   waiting.push(n)
  }
 }
 if(f>=1&&f<=16){
  const quota=bounded?Math.ceil(waiting.length/(17-f)):waiting.length
  for(let i=0;i<quota;i++){const n=waiting.pop();loosen(n,1,-1,0,1);flight.push(n)}
 }
 if(f>=2&&f<=21){
  const count=Math.ceil(flight.length/(bounded?Math.min(3,22-f):22-f))
  for(let j=0;j<count;j++){
   const n=flight.pop()
   X[n*3+1]=4.5
   if(j%9===0)sim.queueCrack(n)
   settle(n);rest.push(n)
   sim.unqueueCrack(n)
  }
 }
 if(f>=22&&f<110){
  // Reuse freed holes through the real allocator.
  for(let j=0;j<Math.ceil(N/3500)&&rest.length;j++){
   const n=rest.pop();kill(n);holes++
  }
  if(f%4===0&&ix<jobs.length)expand()
  for(let j=0;j<Math.floor(N/300)&&rest.length;j++){
   const n=rest.pop();loosen(n,1,-1,0,1);flight.push(n)
  }
  while(flight.length>Math.floor(N/60)){
   const n=flight.shift();X[n*3]+=0.125;settle(n);rest.unshift(n)
  }
 }
 for(const n of flight){X[n*3]+=0.03125;Q[n*4+1]=f/256;Q[n*4+3]=Math.sqrt(1-(f/256)**2)}
 // Scripted pose stream with explicit refresh, no integration or act budget.
 act.length=0;Bd.fin=1;Bd.dirty=0
}
const layouts=[]
function layout(size,adaptive,pad=0){
 const pages=[]
 for(let i=0;i<N;i+=size)pages.push(page(i,Math.min(size,N-i),adaptive,pad))
 layouts.push({name:size+(adaptive===2?'s':adaptive?'a':'f')+(pad?'+'+pad:''),pages,rows:[]})
}
const unit=[1024,2048,8192][level]
layout(unit,2)
const negative=process.argv.includes('--absolute')?'absolute':process.argv.includes('--last')?'last':''
const policies=negative?[[negative,negative==='last'?4:1]]:[['view',1],['pool',1],['hybrid',1],['relative',1],['view',4],['pool',4],['hybrid',4],['relative',4]]
if(timed)assert(!negative)
const trials=policies.filter(([,p])=>!timed||p===1).map(([policy,period])=>{
 const dev=device(),totals=[0,0,0,0],rows=[]
 const clients=layouts[0].pages.flatMap(p=>[0,1].map(c=>p.receiver(dev,policy,c,period)))
 return {policy,period,dev,totals,clients,rows,us:[]}
})
function check(o,cnt){
 for(let c=0;c<2;c++){
  let p=0
  for(const a of o.pages)p=a.verify(c,p)
  assert.equal(p,cnt[c])
 }
}
const times=[]
const rounds=swing?240:stress?16:132
function forced(f){
 // Page 0: nearly full, one over class quota, two over total, and back.
 const m=Math.ceil(unit*9/16)
 if([0,1,2,4,7,9,11,13].includes(f)){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[i*4+3]=i<([1,2,4].includes(f)?m+(f===2?3:1):unit/2)?1:0
   if(f===7||f===9||f===11){
    const dual=unit/8+(f===7?0:f===9?2:4)
    B[i*4+3]=i<dual?.5:(i-dual)%2
   }
   bits[i>>>5]|=1<<(i&31)
  }
 }
 if(f===3||f===10){
  S[4][7]^=777
  liveBits[0]|=2
 }
 if(f===4||f===13){
  // Recover exactly the previous layout without re-reporting unchanged slots 0 and 1.
  bits[0]&=~3
  for(let i=0;i<unit;i++)B[i*4+3]=i<unit/2?1:0
  if(f===13)for(let i=0;i<unit;i++)B[i*4+3]=i<unit/8?.5:(i-unit/8)%2
 }
}
// Oscillating class demand near the joint capacity, across the first page.
// Leave exactly 1/8 of page slots in both classes (Float32 rounding).
function oscillate(f){
 const start=process.argv.includes('--front')?0:Math.floor((N-1)/unit)*unit
 const length=Math.min(unit,N-start)
 assert(start%32===0 && length<=unit)
 return tailFrame(f,length,D.subarray(4*start),B.subarray(4*start),
  bits.subarray(start/32),S[4].subarray(4*start),liveBits.subarray(start/32))
}
function tailFrame(f,unit,D,B,bits,P,liveBits){
 const dual=plain?0:unit>>>3,center=(unit+dual)>>>1
 if(f===0){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[4*i+3]=i<dual?.5+2**-27:i<center?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 const delta=(plain?(unit>>>4):0)+[1,8,32,33,64][Math.floor(f/48)]
 const l=center-delta,r=center+delta
 for(let i=l;i<r;i++){
  B[4*i+3]=(f&1)?0:1
  bits[i>>>5]|=1<<(i&31)
 }
 // prevent carryover on transitions and keep inactive indices stationary
 if(!(f%48)){
  for(let i=center-(unit>>>4)-64;i<center+(unit>>>4)+64;i++){
   B[i*4+3]=i<center+delta?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 for(let j=0;j<16;j++){
  const i=(j*29+3)%(unit>>>3)
  P[i*4]=f+j
  liveBits[i>>>5]|=1<<(i&31)
 }
}
// High occupancy variation, includes class flips, holes, two-class records,
// word edges, source page boundaries and the final partial page.
function fuzzFrame(f){
 let z=(f+1)*747
 const rnd=()=> (z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296
 for(let base=0;base<N;base+=unit){
  const len=Math.min(unit,N-base),block=(f+(base/unit)*7)%61
  const n=block===0?len:block===18?Math.floor(len*.4):block===33?Math.floor(len*.25):9
  for(let k=0;k<n;k++){
   const i=base+(n===len?k:k<5?[0,31,32,len-2,len-1][k]:Math.floor(rnd()*len))
   D[4*i]=block===50||rnd()<.015?0:1
   B[4*i+3]=rnd()<(block<18?.04:block<33?.83:.003)?.5:+(rnd()<(block%6<3?.96:.03))
   S[0][4*i]=f*100000+i
   bits[i>>>5]|=1<<(i&31)
  }
  for(let k=0;k<20;k++){
   const i=base+Math.floor(rnd()*len)
   S[5][4*i]=i+f
   liveBits[i>>>5]|=1<<(i&31)
  }
 }
}
for(let f=0;f<rounds;f++){
 if((!stress&&!swing&&!fuzz)||f===0)advance(f)
 const s=performance.now()
 if((!stress&&!swing&&!fuzz)||!f)sim.draw()
 times.push(Math.round((performance.now()-s)*1000))
 if(fuzz)fuzzFrame(f);else if(swing)oscillate(f);else if(stress)forced(f)
 for(let j=0;j<layouts.length;j++){
  const o=layouts[(f+(reverse?layouts.length-1-j:j))%layouts.length]
  const row=Array(13).fill(0),t=performance.now()
  for(const a of o.pages)a.step(f,row)
  row[0]=Math.round((performance.now()-t)*1000)
  o.rows.push(row)
 }
 const cnt=timed?null:reference()
 for(const o of layouts){
  if(!timed)check(o,cnt)
  for(let j=0;j<trials.length;j++){
   const v=trials[(f+(reverse?trials.length-1-j:j))%trials.length]
   const before=v.dev.stats(),t=v.totals.slice()
   const begin=performance.now()
   for(const x of v.clients)x.present(f,v.totals)
   v.us.push(Math.round((performance.now()-begin)*1000))
   const end=v.dev.stats()
   v.rows.push([...end.map((n,i)=>i<4?n-before[i]:n),...v.totals.map((n,i)=>n-t[i]),o.rows.at(-1)[9],o.rows.at(-1)[10]])
  }
 }
 bits.fill(0);liveBits.fill(0)
}
assert(!negative)
for(const v of trials){
 const {rows,policy,period}=v
 if(timed)console.log('microseconds',policy,JSON.stringify(v.us))
 else console.log('raw',policy,period,JSON.stringify(rows))
 for(const [lo,hi] of [[0,rounds],...(swing?[[8,48],[200,240]]:stress?[]:[[22,110],[110,132]])]){
  const r=rows.slice(lo,hi)
  const stats=r.reduce((a,b)=>b.map((x,i)=>i===4||i===5?Math.max(a[i],x):a[i]+x),Array(12).fill(0))
  console.log('total',N,policy,period,lo,hi,...stats)
 }
 for(const x of v.clients)x.dispose()
 assert.equal(v.dev.stats()[4],0)
}
console.log(timed?'timed':'checked',N,rounds,trials.length)

}else if(process.argv.includes('--hybrid')){
const timed=process.argv.includes('--bench')
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)

// Pin local Three and expose only the two internal functions used in this test.
const lib=fs.readFileSync(process.argv[3],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(lib)+'\0'+lib).digest('hex'),'b478f5709ec3c218cb21d02422be410229e07c4e')
const T={}
Function('module','exports',lib.replace('t.REVISION=', 't.attributesForTest=_r,t.bindingForTest=Tr,t.REVISION='))({exports:T},T)
assert.equal(T.REVISION,'159')
const clip=lib.match(/const t=void 0!==n\._maxInstanceCount\?n\._maxInstanceCount:1\/0,e=Math.min\(n.instanceCount,t\)/)[0]
const count=Function('n',clip+';return e')
const names=['iA','iB','iC','iD','iP','iQ','iT']
const attrs=Object.fromEntries(names.map((k,i)=>[k,{location:i,locationSize:1}]))
const prog={id:31,getAttributes:()=>attrs}
const noop=()=>{}
function device(){
 let active,vao,bytes=0,peak=0,calls=0,alloc=0,tx=0,ptr=0
 const gl={FLOAT:5126,INT:5124,UNSIGNED_INT:5125,ARRAY_BUFFER:34962,MAX_VERTEX_ATTRIBS:34921,
  getParameter:()=>16,createVertexArray:()=>[],bindVertexArray(v){vao=v},deleteVertexArray:noop,
  enableVertexAttribArray:noop,disableVertexAttribArray:noop,vertexAttribDivisor:noop,
  createBuffer:()=>({}),bindBuffer(t,b){active=b},
  deleteBuffer(b){bytes-=b.data.byteLength;b.data=null},
  bufferData(t,v){active.data=new Uint8Array(v.byteLength);active.data.set(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))
    bytes+=v.byteLength;peak=Math.max(peak,bytes);alloc++;tx+=v.byteLength;calls++},
  bufferSubData(t,off,v,start=0,len=0){
    const n=(len||v.length-start)*4
    active.data.set(new Uint8Array(v.buffer,v.byteOffset+start*4,n),off)
    tx+=n;calls++
  },
  vertexAttribPointer(i,size,type,norm,stride,offset){
   assert(type===5126&&stride===size*4&&offset===0)
   vao[i]=active;ptr++
  }}
 const cap={isWebGL2:true},a=T.attributesForTest(gl,cap),b=T.bindingForTest(gl,{},a,cap)
 function draw(g,n){
   for(const x of Object.values(g.attributes))a.update(x,gl.ARRAY_BUFFER)
   g.instanceCount=n
   b.setup({}, {},prog,g,null)
   return count(g)
 }
 function drop(g){
  b.releaseStatesOfGeometry(g)
  for(const x of Object.values(g.attributes))a.remove(x)
 }
 return {draw,drop,read:k=>vao[k].data,stats:()=>[tx,calls,alloc,ptr,bytes,peak]}
}
function testCaps(){
 const dev=device(),g=new T.InstancedBufferGeometry()
 const make=n=>new T.InstancedBufferAttribute(new Float32Array(n*4),4)
 g.setAttribute('iA',make(8))
 assert.equal(dev.draw(g,8),8)
 const old=g.attributes.iA
 old.array=new Float32Array(12*4);old.needsUpdate=true
 assert.throws(()=>dev.draw(g,12),e=>{console.log('resize',e.message);return /Resizing/.test(e.message)})
 dev.drop(g);g.setAttribute('iA',make(12))
 const n=dev.draw(g,12);console.log('replaced attribute without resetting geometry cap',n,'requested',12);assert.equal(n,8)
 dev.drop(g)
 const fresh=new T.InstancedBufferGeometry()
 fresh.setAttribute('iA',make(12))
 assert.equal(dev.draw(fresh,12),12);dev.drop(fresh);assert.equal(dev.stats()[4],0)
 console.log('fresh geometry',12)
}
testCaps()

const level=Number(process.argv[4]??2)
assert([0,1,2].includes(level))
const N=[6000,15000,56000][level],reverse=process.argv.includes('--reverse')
const stress=process.argv.includes('--stress'),bad=process.argv.includes('--bad'),bounded=true
const plain=process.argv.includes('--plain')
const fuzz=process.argv.includes('--fuzz')
const shift=process.argv.includes('--shift'),wrong=process.argv.includes('--wrong')
const swing=process.argv.includes('--swing')
const mode='guard'
const widths=[4,4,4,4,4,4,1]
const array=()=>widths.map(w=>new Uint32Array(N*w))
const S=array(),B=new Float32Array(S[1].buffer),D=new Float32Array(S[3].buffer)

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

const bits=new Uint32Array(Math.ceil(N/32))
const liveBits=new Uint32Array(bits.length)
const starts=new Int32Array(769),ends=new Int32Array(769),plan=new Int32Array(3*769),full=new Int32Array(2*Math.ceil(N*9/16)+128)
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}


function page(off,N,adaptive,pad){
 const S2=S.map((a,k)=>a.subarray(off*widths[k],(off+N)*widths[k]))
 const b=new Float32Array(S2[1].buffer,S2[1].byteOffset,N*4),d=new Float32Array(S2[3].buffer,S2[3].byteOffset,N*4)
 const W=Math.ceil(N/32),struct=bits.subarray(off>>>5,(off>>>5)+W),motion=liveBits.subarray(off>>>5,(off>>>5)+W)
 return kernel(off,N,adaptive,pad,S2,b,d,struct,motion,W)
}
// Single backing store per attribute across all pages. No tail padding.
// Only the unused part of a presentation view may overlap the next page.
const capacityAllPages=2*Math.ceil(N*9/16),poolRecords=capacityAllPages+(process.argv.includes("--pad384")?384:0)
const arena=widths.map(w=>new Uint32Array(poolRecords*w))
function kernel(off,N,adaptive,pad,S,B,D,bits,liveBits,W){
const cap=2*(Math.ceil(N*9/16)+pad)
const origin=off*9/8
assert(Number.isInteger(origin)&&pad===0&&origin+cap<=poolRecords)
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

function alloc(){
 return {mask:[new Uint32Array(W),new Uint32Array(W)],pre:[new Uint16Array(W+1),new Uint16Array(W+1)],lastA:0,lastB:cap/2,id:new Int32Array(cap).fill(-1),
   A:widths.map((w,k)=>arena[k].subarray(origin*w,(origin+cap)*w)),rows:[]}
}
const state=alloc()
state.split=cap/2
let bypass=false
const localLo=[0,0],localHi=[0,0],onlyLo=[0,0],onlyHi=[0,0]
const staticLo=[0,0],staticHi=[0,0],dynLo=[0,0],dynHi=[0,0]
const mirror=widths.map(w=>new Uint32Array(cap*w).fill(0xdeadbeef))
function step(f,row){
 const limit=768,events=ranges(starts,ends,limit)
 let rebuild=!f||events>limit||bypass
 let a=0,b=0
 // Exact capacity preflight, no movement until both counts are known.
 if(rebuild){
  for(let i=0;i<N;i++)if(D[4*i]>0){
   const w=B[4*i+3]
   if(!(w<.5))a++
   if(!(w>.5))b++
  }
 }else{
  a=state.lastA;b=state.lastB-state.split
  for(let j=0;j<events;j++)for(let i=starts[j];i<ends[j];i++){
   const k=i>>>5,bit=1<<(i&31)
   if(state.mask[0][k]&bit)a--
   if(state.mask[1][k]&bit)b--
   if(D[i*4]>0){
    const w=B[i*4+3]
    if(!(w<.5))a++
    if(!(w>.5))b++
   }
  }
 }
 const prev=state.split
 if(a>state.split||b>cap-state.split){
  if(!adaptive||a+b>cap){
   bypass=true;row[9]++
   row[5]+=2;row[6]+=2*N;row[7]+=100*N;row[8]+=7
   return
  }
  state.split=a+((cap-a-b)>>>1)
  row[10]++;if(adaptive!==2)rebuild=true
 }
 if(bypass){row[11]++;if(bad&&off===0&&N===unit&&!adaptive&&f===4)rebuild=false}
 bypass=false
 if(rebuild){state.lastA=0;state.lastB=state.split;row[12]++}
 const {id,A,lastA,lastB}=state
 let nf=0,nd=0,moved=0,slides=0
 // Move the right class out of the way before the left class grows.
 for(let turn=0;turn<2;turn++){
  const c=!wrong&&state.split>prev?1-turn:turn
  const mask=state.mask[c],pre=state.pre[c],base=c?state.split:0,end=c?lastB:lastA
  const stop=c?cap:state.split
  let ll=cap,lh=0
  let lo=cap,hi=0,loD=cap,hiD=0
  function active(i){
   const v=B[i*4+3]
   return D[i*4]>0&&!(c?v>.5:v<.5)
  }
  if(rebuild){
   mask.fill(0)
   for(let i=0;i<N;i++)if(active(i))mask[i>>>5]|=1<<(i&31)
  }else if(events){
   let m=0,last=c?prev:0,d=base-last
   // Compute all old ranks before mutating either membership or prefix.
   for(let p=0;p<=events;p++){
    const l=p<events?starts[p]:N,x=rank(mask,pre,l)
    // A class-local destination changes when its local rank changes,
    // even if its absolute index did not move in the shared CPU array.
    if(d!==(c?base-prev:0)&&x>last){ll=Math.min(ll,last+d);lh=Math.max(lh,x+d)}
    if(d&&x>last){plan[m++]=last;plan[m++]=x;plan[m++]=d}
    if(p<events){
     last=rank(mask,pre,ends[p])
     d-=last-x
     for(let i=l;i<ends[p];i++)if(active(i))d++
    }
   }
   assert(end+d<=stop)
   function slide(l,r,d){
    lo=Math.min(lo,l+d);hi=Math.max(hi,r+d)
    id.copyWithin(l+d,l,r)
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
  assert(next<=stop)
  if(rebuild){lo=base;hi=next}
  if(rebuild){
   let out=base
   for(let i=0;i<N;i++)if(active(i)){id[out]=i;full[nf++]=out++}
  }else{
   for(let p=0;p<events;p++){
    let out=rank(mask,pre,starts[p])
    ll=Math.min(ll,out);lo=Math.min(lo,out)
    for(let i=starts[p];i<ends[p];i++)if(active(i)){id[out]=i;full[nf++]=out++}
    lh=Math.max(lh,out);hi=Math.max(hi,out)
   }
    for(let w=0;w<W;w++){
     const members=mask[w]
     let x=members&liveBits[w]&~bits[w]
     while(x){
      const bit=x&-x
      const j=pre[w]+pop(members&(bit-1))
      loD=Math.min(loD,j);hiD=Math.max(hiD,j+1)
      nd++
       const i=w*32+31-Math.clz32(bit),x4=4*i,y4=4*j
       for(let k=4;k<6;k++){
        const u=S[k],v=A[k]
        v[y4]=u[x4];v[y4+1]=u[x4+1];v[y4+2]=u[x4+2];v[y4+3]=u[x4+3]
       }
       A[6][j]=S[6][i]
      x&=x-1
     }
    }
  }
  id.fill(-1,next,end)
  if(c)state.lastB=next;else state.lastA=next

  localLo[c]=rebuild?base:ll;localHi[c]=rebuild?next:lh
  onlyLo[c]=loD;onlyHi[c]=hiD
  staticLo[c]=lo;staticHi[c]=hi
  dynLo[c]=Math.min(lo,loD);dynHi[c]=Math.max(hi,hiD)
  if(next>base){row[5]++;row[6]+=next-base}
  if(hi>lo){row[7]+=(hi-lo)*64;row[8]+=4}
  if(dynHi[c]>dynLo[c]){row[7]+=(dynHi[c]-dynLo[c])*36;row[8]+=3}
 }
 assert(nf<=cap&&nd<=cap)
 copy(full,nf,0)
 row[1]+=nf;row[2]+=nd;row[3]+=moved;row[4]+=slides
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
// Mirror only modeled dirty intervals. Raw bypass uses both shader filters.
function verify(c,pos){
 const {id,A,split,lastA,lastB}=state
 if(bypass){
  for(let i=0;i<N;i++){
   if(D[i*4]<=0||(c?B[i*4+3]>.5:B[i*4+3]<.5))continue
   assert.equal(ids[c][pos],off+i)
   for(let k=0;k<7;k++){
    const w=widths[k]
    for(let j=0;j<w;j++)assert.equal(S[k][w*i+j],ref[c][k][w*pos+j])
   }
   pos++
  }
  return pos
 }
 const base=c?split:0,end=c?lastB:lastA
 for(let j=base;j<end;j++)assert.equal(off+id[j],ids[c][pos+j-base])
 for(let k=0;k<7;k++){
  const w=widths[k],lo=k<4?staticLo[c]:dynLo[c],hi=k<4?staticHi[c]:dynHi[c]
  if(lo<hi){
   assert(lo>=base&&hi<=end)
   mirror[k].set(A[k].subarray(lo*w,hi*w),lo*w)
  }
  const want=Buffer.from(ref[c][k].buffer,pos*w*4,(end-base)*w*4)
  for(const arr of [A,mirror])assert(Buffer.from(arr[k].buffer,arr[k].byteOffset+base*w*4,(end-base)*w*4).equals(want),'attribute '+k)
 }
 return pos+end-base
}
// Two independent devices per strategy and cadence would hide VAO state errors.
// Instead all pages and both classes of one policy share one device.
function receiver(dev,policy,c,period){
 let g=null,base0=-1,size=0,draws=0
 let minS=N,maxS=0,minD=N,maxD=0,force=true
 function skip(){force=true}
 function dispose(){if(g)dev.drop(g);g=null}
 function present(f,totals){
  if(bypass){skip();return}
  const base=c?state.split:0,len=(c?state.lastB:state.lastA)-base
  const extent=c?cap-state.split:state.split
  const change=base0!==base
  const exact=policy==='view',tight=policy==='tight',slide=policy==='pool'||(policy==='hybrid'&&origin+cap<capacityAllPages)
  const room=(tight?cap:poolRecords-origin+(process.argv.includes('--unsafe')?1024:0))-base
  if(policy==='last'){minS=N;maxS=0;minD=N;maxD=0}
  if(policy==='refresh'&&change)force=true
  const rel=policy!=='absolute'&&policy!=='view'
  const l=(rel?localLo[c]:staticLo[c])-base,h=(rel?localHi[c]:staticHi[c])-base
  if(h>l){
   minS=Math.min(minS,l);maxS=Math.max(maxS,h)
   minD=Math.min(minD,l);maxD=Math.max(maxD,h)
  }
  if(onlyHi[c]>onlyLo[c]){
   minD=Math.min(minD,onlyLo[c]-base);maxD=Math.max(maxD,onlyHi[c]-base)
  }
  if(f!==0&&f!==rounds-1&&(f+c+off/unit)%period!==0)return
  if(!len)return
  const fresh=!g||(exact?(change||size!==extent):len>size||(slide&&size>room))
  if(fresh){
   dispose()
   size=exact?extent:Math.min(slide?room:N,N,Math.ceil(len/256)*256)
   g=new T.InstancedBufferGeometry()
   for(let k=0;k<7;k++){
    const w=widths[k]
    const v=(exact||slide)?new Float32Array(state.A[k].buffer,state.A[k].byteOffset+base*4*w,size*w):new Float32Array(size*w)
    const a=new T.InstancedBufferAttribute(v,w).setUsage(T.DynamicDrawUsage)
    if(!slide&&!exact)a.words=new Uint32Array(v.buffer,v.byteOffset,v.length)
    g.setAttribute(names[k],a)
   }
   force=true
  }
  assert(len<=size&&base+len<=cap)
  if(slide&&change&&!fresh){
   for(let k=0;k<7;k++){
    const w=widths[k],a=g.attributes[names[k]]
    const movedView=new Float32Array(state.A[k].buffer,state.A[k].byteOffset+base*4*w,size*w)
    assert.equal(a.array.length,movedView.length)
    a.array=movedView
    totals[3]++
   }
  }
  if(force){minS=minD=0;maxS=maxD=len}
  for(let k=0;k<7;k++){
   const lo=k<4?minS:minD,hi=Math.min(len,k<4?maxS:maxD)
   if(hi<=lo)continue
   const w=widths[k],a=g.attributes[names[k]]
   if(!exact&&!slide){
    a.words.set(state.A[k].subarray((lo+base)*w,(hi+base)*w),lo*w)
    totals[0]+=(hi-lo)*w*4
   }
   if(!fresh){
    a._updateRange.offset=lo*w;a._updateRange.count=(hi-lo)*w
    a.needsUpdate=true
   }
  }
  assert.equal(dev.draw(g,len),len)
  if(!timed)for(let k=0;k<7;k++){
   const w=widths[k],n=len*w*4
   const got=Buffer.from(dev.read(k).buffer,0,n)
   const want=Buffer.from(state.A[k].buffer,state.A[k].byteOffset+base*w*4,n)
   if(!got.equals(want)){
    if(policy==='absolute'||policy==='last'){
     console.log('negative',policy,'frame',f,'page',off,'class',c,'attribute',names[k],'oldBase',base0,'newBase',base)
     process.exit(0)
    }
    throw Error(JSON.stringify({policy,f,off,c,k,base,base0,len,minS,maxS,minD,maxD}))
   }
  }
  totals[1]++
  totals[2]+=len
  minS=minD=N;maxS=maxD=0;force=false;base0=base
 }
 return {present,dispose}
}
return {step,verify,receiver}
}

// Source-only replay. No renderer or external dependencies.
const L=src.split('\n'),part=(i,j)=>L.slice(i-1,j).join('\n')
const declare=[[3,98],[243,354],[411,615],[646,659],[721,851],[902,962],[978,996],[1056,1060],[1243,1251],[2388,2388],[2414,2438],[2754,2754]].map(x=>part(...x)).join('\n')
let init=declare.replace('used = Math.max(used, n + 1);','$& fullMark(n);')
 .replace('Bd.at.iD.array[n * 4] = 0;', '$& fullMark(n);')
 .replace('Bd.tm.array[n] = t;', '$& changed(n);')
 .replace('A[k * 4 + 3] = 2;', '$& changed(k);')
if(mode==='event')init=init.replaceAll('ST[n] = 3;', '$& changed(n);')
let scatter=part(2885,2926)
let note=mode==='raw'?'':mode==='all'?'changed(i);':'if(ST[i]!==3)changed(i);'
if(mode==='guard')note='changed(i);'
if(mode==='guard')scatter=scatter.replace('P[a] = X[b];',`
 if(ST[i]===3&&p[a]===x[b]&&p[a+1]===x[b+1]&&p[a+2]===x[b+2]&&
 r[a]===q[a]&&r[a+1]===q[a+1]&&r[a+2]===q[a+2]&&r[a+3]===q[a+3])continue;
 P[a] = X[b];`)
scatter=scatter.replace('R[a + 3] = Q[a + 3];','$& '+note)
const source=init+`
 const x=new Uint32Array(X.buffer),q=new Uint32Array(Q.buffer),p=S[4],r=S[5]
 const att=i=>({array:new Float32Array(S[i].buffer),_updateRange:{}})
 Bd.at=Object.fromEntries(['iA','iB','iC','iD','iP','iQ'].map((k,j)=>[k,att(j)]))
 Bd.tm=att(6);Bd.tm.array.fill(-1e4);Bd.m=[{geometry:{}},{geometry:{}}]
 Bd.where=()=>null;Bd.lamps=()=>{}
 return {Bd,X,Q,ST,TY,act,loosen,kill,settle,mid,queueCrack,unqueueCrack,draw(){${scatter}},size(){return used}}
}`
let seed=347
const math=Object.create(Math)
math.random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32
const G={level,t:0,cam:{position:{x:0,y:10,z:0}}}
const V3=()=>({set(x,y,z){Object.assign(this,{x,y,z});return this}})
function hashI(i,j,k=0){
 let n=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(k|0,974634777)
 n=Math.imul(n^(n>>>13),1274126177)
 n=Math.imul(n^(n>>>15),2246822519)
 return ((n^(n>>>16))>>>0)/4294967296
}
const nop=()=>{}
const env={G,GY:4,HX:-8192,HS:16384,City:{shaders:{},grid:[],forget:nop,mark:nop},Rf:{drop:nop},
 Sh:{k:{}},Of:{room:()=>[]},Gd:{on:false},V3,hashI,Math:math,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),mix:(a,b,t)=>a+(b-a)*t,
 S,fullMark(i){bits[i>>>5]|=1<<(i&31)},changed(i){liveBits[i>>>5]|=1<<(i&31)}}
const sim=Function(...Object.keys(env),source)(...Object.values(env))
const {Bd,X,Q,ST,TY,act,mid,loosen,kill,settle}=sim
const jobs=[],standing=[]
function build(){
 let counts=[0,0]
 for(let k=0;Math.min(...counts)<N*.115;k++){
  const h=+(counts[1]<counts[0]),side=h?16:26
  const r={A:new Float32Array([k%12*26,Math.floor(k/12)*26,side,side]),B:new Float32Array([h?8.7:30,.25,.381,h?0:1]),Y:[4]}
  const T=Bd.smash([0,0,0,0,0,0,0,r,0],{y:8})
  assert(T&&T.left===T.cs.length);counts[h]+=T.left
  for(let i=0;i<T.cs.length;i++)jobs.push([T,i])
  assert(k<1000)
 }
 for(let j=jobs.length-1;j>0;j--){
  const k=Math.floor(math.random()*(j+1));[jobs[k],jobs[j]]=[jobs[j],jobs[k]]
 }
}
build()
let ix=0,waiting=[],flight=[],rest=[],opens=0,holes=0
function expand(){
 const [T,c]=jobs[ix++]
 if(!Bd.open(T,c))return
 const E=T.el.get(c)
 opens++
 for(const n of E.e)standing.push(n)
}
function advance(f){
 G.t=f/60
 if(!f)while(sim.size()<N*.72&&ix<jobs.length)expand()
 if(f===1){
  // Trigger the real wall/column edits and internal holes after expansion.
  for(const T of Bd.L){
   const p=mid(T,Math.floor(T.cs.length/2),V3())
   Bd.stage(T,p,3,{x:p.x+5,z:p.z})
  }
  const unique=[...new Set(standing)].filter(n=>ST[n]===1)
  for(let j=0;j<unique.length;j++){
   const n=unique[j]
   if(j%4===0)continue
   waiting.push(n)
  }
 }
 if(f>=1&&f<=16){
  const quota=bounded?Math.ceil(waiting.length/(17-f)):waiting.length
  for(let i=0;i<quota;i++){const n=waiting.pop();loosen(n,1,-1,0,1);flight.push(n)}
 }
 if(f>=2&&f<=21){
  const count=Math.ceil(flight.length/(bounded?Math.min(3,22-f):22-f))
  for(let j=0;j<count;j++){
   const n=flight.pop()
   X[n*3+1]=4.5
   if(j%9===0)sim.queueCrack(n)
   settle(n);rest.push(n)
   sim.unqueueCrack(n)
  }
 }
 if(f>=22&&f<110){
  // Reuse freed holes through the real allocator.
  for(let j=0;j<Math.ceil(N/3500)&&rest.length;j++){
   const n=rest.pop();kill(n);holes++
  }
  if(f%4===0&&ix<jobs.length)expand()
  for(let j=0;j<Math.floor(N/300)&&rest.length;j++){
   const n=rest.pop();loosen(n,1,-1,0,1);flight.push(n)
  }
  while(flight.length>Math.floor(N/60)){
   const n=flight.shift();X[n*3]+=0.125;settle(n);rest.unshift(n)
  }
 }
 for(const n of flight){X[n*3]+=0.03125;Q[n*4+1]=f/256;Q[n*4+3]=Math.sqrt(1-(f/256)**2)}
 // Scripted pose stream with explicit refresh, no integration or act budget.
 act.length=0;Bd.fin=1;Bd.dirty=0
}
const layouts=[]
function layout(size,adaptive,pad=0){
 const pages=[]
 for(let i=0;i<N;i+=size)pages.push(page(i,Math.min(size,N-i),adaptive,pad))
 layouts.push({name:size+(adaptive===2?'s':adaptive?'a':'f')+(pad?'+'+pad:''),pages,rows:[]})
}
const unit=[1024,2048,8192][level]
layout(unit,2)
const negative=process.argv.includes('--absolute')?'absolute':process.argv.includes('--last')?'last':''
const policies=negative?[[negative,negative==='last'?4:1]]:[['view',1],['pool',1],['hybrid',1],['relative',1],['view',4],['pool',4],['hybrid',4],['relative',4]]
if(timed)assert(!negative)
const trials=policies.filter(([,p])=>!timed||p===1).map(([policy,period])=>{
 const dev=device(),totals=[0,0,0,0],rows=[]
 const clients=layouts[0].pages.flatMap(p=>[0,1].map(c=>p.receiver(dev,policy,c,period)))
 return {policy,period,dev,totals,clients,rows,us:[]}
})
function check(o,cnt){
 for(let c=0;c<2;c++){
  let p=0
  for(const a of o.pages)p=a.verify(c,p)
  assert.equal(p,cnt[c])
 }
}
const times=[]
const rounds=swing?240:stress?16:132
function forced(f){
 // Page 0: nearly full, one over class quota, two over total, and back.
 const m=Math.ceil(unit*9/16)
 if([0,1,2,4,7,9,11,13].includes(f)){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[i*4+3]=i<([1,2,4].includes(f)?m+(f===2?3:1):unit/2)?1:0
   if(f===7||f===9||f===11){
    const dual=unit/8+(f===7?0:f===9?2:4)
    B[i*4+3]=i<dual?.5:(i-dual)%2
   }
   bits[i>>>5]|=1<<(i&31)
  }
 }
 if(f===3||f===10){
  S[4][7]^=777
  liveBits[0]|=2
 }
 if(f===4||f===13){
  // Recover exactly the previous layout without re-reporting unchanged slots 0 and 1.
  bits[0]&=~3
  for(let i=0;i<unit;i++)B[i*4+3]=i<unit/2?1:0
  if(f===13)for(let i=0;i<unit;i++)B[i*4+3]=i<unit/8?.5:(i-unit/8)%2
 }
}
// Oscillating class demand near the joint capacity, across the first page.
// Leave exactly 1/8 of page slots in both classes (Float32 rounding).
function oscillate(f){
 const start=process.argv.includes('--front')?0:Math.floor((N-1)/unit)*unit
 const length=Math.min(unit,N-start)
 assert(start%32===0 && length<=unit)
 return tailFrame(f,length,D.subarray(4*start),B.subarray(4*start),
  bits.subarray(start/32),S[4].subarray(4*start),liveBits.subarray(start/32))
}
function tailFrame(f,unit,D,B,bits,P,liveBits){
 const dual=plain?0:unit>>>3,center=(unit+dual)>>>1
 if(f===0){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[4*i+3]=i<dual?.5+2**-27:i<center?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 const delta=(plain?(unit>>>4):0)+[1,8,32,33,64][Math.floor(f/48)]
 const l=center-delta,r=center+delta
 for(let i=l;i<r;i++){
  B[4*i+3]=(f&1)?0:1
  bits[i>>>5]|=1<<(i&31)
 }
 // prevent carryover on transitions and keep inactive indices stationary
 if(!(f%48)){
  for(let i=center-(unit>>>4)-64;i<center+(unit>>>4)+64;i++){
   B[i*4+3]=i<center+delta?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 for(let j=0;j<16;j++){
  const i=(j*29+3)%(unit>>>3)
  P[i*4]=f+j
  liveBits[i>>>5]|=1<<(i&31)
 }
}
// High occupancy variation, includes class flips, holes, two-class records,
// word edges, source page boundaries and the final partial page.
function fuzzFrame(f){
 let z=(f+1)*747
 const rnd=()=> (z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296
 for(let base=0;base<N;base+=unit){
  const len=Math.min(unit,N-base),block=(f+(base/unit)*7)%61
  const n=block===0?len:block===18?Math.floor(len*.4):block===33?Math.floor(len*.25):9
  for(let k=0;k<n;k++){
   const i=base+(n===len?k:k<5?[0,31,32,len-2,len-1][k]:Math.floor(rnd()*len))
   D[4*i]=block===50||rnd()<.015?0:1
   B[4*i+3]=rnd()<(block<18?.04:block<33?.83:.003)?.5:+(rnd()<(block%6<3?.96:.03))
   S[0][4*i]=f*100000+i
   bits[i>>>5]|=1<<(i&31)
  }
  for(let k=0;k<20;k++){
   const i=base+Math.floor(rnd()*len)
   S[5][4*i]=i+f
   liveBits[i>>>5]|=1<<(i&31)
  }
 }
}
for(let f=0;f<rounds;f++){
 if((!stress&&!swing&&!fuzz)||f===0)advance(f)
 const s=performance.now()
 if((!stress&&!swing&&!fuzz)||!f)sim.draw()
 times.push(Math.round((performance.now()-s)*1000))
 if(fuzz)fuzzFrame(f);else if(swing)oscillate(f);else if(stress)forced(f)
 for(let j=0;j<layouts.length;j++){
  const o=layouts[(f+(reverse?layouts.length-1-j:j))%layouts.length]
  const row=Array(13).fill(0),t=performance.now()
  for(const a of o.pages)a.step(f,row)
  row[0]=Math.round((performance.now()-t)*1000)
  o.rows.push(row)
 }
 const cnt=timed?null:reference()
 for(const o of layouts){
  if(!timed)check(o,cnt)
  for(let j=0;j<trials.length;j++){
   const v=trials[(f+(reverse?trials.length-1-j:j))%trials.length]
   const before=v.dev.stats(),t=v.totals.slice()
   const begin=performance.now()
   for(const x of v.clients)x.present(f,v.totals)
   v.us.push(Math.round((performance.now()-begin)*1000))
   const end=v.dev.stats()
   v.rows.push([...end.map((n,i)=>i<4?n-before[i]:n),...v.totals.map((n,i)=>n-t[i]),o.rows.at(-1)[9],o.rows.at(-1)[10]])
  }
 }
 bits.fill(0);liveBits.fill(0)
}
assert(!negative)
for(const v of trials){
 const {rows,policy,period}=v
 if(timed)console.log('microseconds',policy,JSON.stringify(v.us))
 else console.log('raw',policy,period,JSON.stringify(rows))
 for(const [lo,hi] of [[0,rounds],...(swing?[[8,48],[200,240]]:stress?[]:[[22,110],[110,132]])]){
  const r=rows.slice(lo,hi)
  const stats=r.reduce((a,b)=>b.map((x,i)=>i===4||i===5?Math.max(a[i],x):a[i]+x),Array(12).fill(0))
  console.log('total',N,policy,period,lo,hi,...stats)
 }
 for(const x of v.clients)x.dispose()
 assert.equal(v.dev.stats()[4],0)
}
console.log(timed?'timed':'checked',N,rounds,trials.length)

}else {
const timed=process.argv.includes('--bench')
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto')
const src=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
for(const s of ['iB.w>.5','iB.w<.5','z.x<=0.','Bd.at.iD.array[n * 4] = 0','m.geometry.instanceCount = used'])assert(src.includes(s))
console.log(process.version,process.platform,process.arch)

// Pin local Three and expose only the two internal functions used in this test.
const lib=fs.readFileSync(process.argv[3],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(lib)+'\0'+lib).digest('hex'),'b478f5709ec3c218cb21d02422be410229e07c4e')
const T={}
Function('module','exports',lib.replace('t.REVISION=', 't.attributesForTest=_r,t.bindingForTest=Tr,t.REVISION='))({exports:T},T)
assert.equal(T.REVISION,'159')
const clip=lib.match(/const t=void 0!==n\._maxInstanceCount\?n\._maxInstanceCount:1\/0,e=Math.min\(n.instanceCount,t\)/)[0]
const count=Function('n',clip+';return e')
const names=['iA','iB','iC','iD','iP','iQ','iT']
const attrs=Object.fromEntries(names.map((k,i)=>[k,{location:i,locationSize:1}]))
const prog={id:31,getAttributes:()=>attrs}
const noop=()=>{}
function device(){
 let active,vao,bytes=0,peak=0,calls=0,alloc=0,tx=0,ptr=0
 const gl={FLOAT:5126,INT:5124,UNSIGNED_INT:5125,ARRAY_BUFFER:34962,MAX_VERTEX_ATTRIBS:34921,
  getParameter:()=>16,createVertexArray:()=>[],bindVertexArray(v){vao=v},deleteVertexArray:noop,
  enableVertexAttribArray:noop,disableVertexAttribArray:noop,vertexAttribDivisor:noop,
  createBuffer:()=>({}),bindBuffer(t,b){active=b},
  deleteBuffer(b){bytes-=b.data.byteLength;b.data=null},
  bufferData(t,v){active.data=new Uint8Array(v.byteLength);active.data.set(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))
    bytes+=v.byteLength;peak=Math.max(peak,bytes);alloc++;tx+=v.byteLength;calls++},
  bufferSubData(t,off,v,start=0,len=0){
    const n=(len||v.length-start)*4
    active.data.set(new Uint8Array(v.buffer,v.byteOffset+start*4,n),off)
    tx+=n;calls++
  },
  vertexAttribPointer(i,size,type,norm,stride,offset){
   assert(type===5126&&stride===size*4&&offset===0)
   vao[i]=active;ptr++
  }}
 const cap={isWebGL2:true},a=T.attributesForTest(gl,cap),b=T.bindingForTest(gl,{},a,cap)
 function draw(g,n){
   for(const x of Object.values(g.attributes))a.update(x,gl.ARRAY_BUFFER)
   g.instanceCount=n
   b.setup({}, {},prog,g,null)
   return count(g)
 }
 function drop(g){
  b.releaseStatesOfGeometry(g)
  for(const x of Object.values(g.attributes))a.remove(x)
 }
 return {draw,drop,read:k=>vao[k].data,stats:()=>[tx,calls,alloc,ptr,bytes,peak]}
}
function testCaps(){
 const dev=device(),g=new T.InstancedBufferGeometry()
 const make=n=>new T.InstancedBufferAttribute(new Float32Array(n*4),4)
 g.setAttribute('iA',make(8))
 assert.equal(dev.draw(g,8),8)
 const old=g.attributes.iA
 old.array=new Float32Array(12*4);old.needsUpdate=true
 assert.throws(()=>dev.draw(g,12),e=>{console.log('resize',e.message);return /Resizing/.test(e.message)})
 dev.drop(g);g.setAttribute('iA',make(12))
 const n=dev.draw(g,12);console.log('replaced attribute without resetting geometry cap',n,'requested',12);assert.equal(n,8)
 dev.drop(g)
 const fresh=new T.InstancedBufferGeometry()
 fresh.setAttribute('iA',make(12))
 assert.equal(dev.draw(fresh,12),12);dev.drop(fresh);assert.equal(dev.stats()[4],0)
 console.log('fresh geometry',12)
}
testCaps()

const level=Number(process.argv[4]??2)
assert([0,1,2].includes(level))
const N=[6000,15000,56000][level],reverse=process.argv.includes('--reverse')
const stress=process.argv.includes('--stress'),bad=process.argv.includes('--bad'),bounded=true
const plain=process.argv.includes('--plain')
const fuzz=process.argv.includes('--fuzz')
const shift=process.argv.includes('--shift'),wrong=process.argv.includes('--wrong')
const swing=process.argv.includes('--swing')
const mode='guard'
const widths=[4,4,4,4,4,4,1]
const array=()=>widths.map(w=>new Uint32Array(N*w))
const S=array(),B=new Float32Array(S[1].buffer),D=new Float32Array(S[3].buffer)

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

const bits=new Uint32Array(Math.ceil(N/32))
const liveBits=new Uint32Array(bits.length)
const starts=new Int32Array(769),ends=new Int32Array(769),plan=new Int32Array(3*769),full=new Int32Array(2*Math.ceil(N*9/16)+128)
function pop(x){
 x-=x>>>1&0x55555555
 x=(x&0x33333333)+(x>>>2&0x33333333)
 return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24
}
function rank(mask,pre,i){
 return pre[i>>>5]+pop(mask[i>>>5]&((1<<(i&31))-1))
}


function page(off,N,adaptive,pad){
 const S2=S.map((a,k)=>a.subarray(off*widths[k],(off+N)*widths[k]))
 const b=new Float32Array(S2[1].buffer,S2[1].byteOffset,N*4),d=new Float32Array(S2[3].buffer,S2[3].byteOffset,N*4)
 const W=Math.ceil(N/32),struct=bits.subarray(off>>>5,(off>>>5)+W),motion=liveBits.subarray(off>>>5,(off>>>5)+W)
 return kernel(off,N,adaptive,pad,S2,b,d,struct,motion,W)
}
// Single backing store per attribute across all pages. No tail padding.
// Only the unused part of a presentation view may overlap the next page.
const poolRecords=2*Math.ceil(N*9/16)
const arena=widths.map(w=>new Uint32Array(poolRecords*w))
function kernel(off,N,adaptive,pad,S,B,D,bits,liveBits,W){
const cap=2*(Math.ceil(N*9/16)+pad)
const origin=off*9/8
assert(Number.isInteger(origin)&&pad===0&&origin+cap<=poolRecords)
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

function alloc(){
 return {mask:[new Uint32Array(W),new Uint32Array(W)],pre:[new Uint16Array(W+1),new Uint16Array(W+1)],lastA:0,lastB:cap/2,id:new Int32Array(cap).fill(-1),
   A:widths.map((w,k)=>arena[k].subarray(origin*w,(origin+cap)*w)),rows:[]}
}
const state=alloc()
state.split=cap/2
let bypass=false
const localLo=[0,0],localHi=[0,0],onlyLo=[0,0],onlyHi=[0,0]
const staticLo=[0,0],staticHi=[0,0],dynLo=[0,0],dynHi=[0,0]
const mirror=widths.map(w=>new Uint32Array(cap*w).fill(0xdeadbeef))
function step(f,row){
 const limit=768,events=ranges(starts,ends,limit)
 let rebuild=!f||events>limit||bypass
 let a=0,b=0
 // Exact capacity preflight, no movement until both counts are known.
 if(rebuild){
  for(let i=0;i<N;i++)if(D[4*i]>0){
   const w=B[4*i+3]
   if(!(w<.5))a++
   if(!(w>.5))b++
  }
 }else{
  a=state.lastA;b=state.lastB-state.split
  for(let j=0;j<events;j++)for(let i=starts[j];i<ends[j];i++){
   const k=i>>>5,bit=1<<(i&31)
   if(state.mask[0][k]&bit)a--
   if(state.mask[1][k]&bit)b--
   if(D[i*4]>0){
    const w=B[i*4+3]
    if(!(w<.5))a++
    if(!(w>.5))b++
   }
  }
 }
 const prev=state.split
 if(a>state.split||b>cap-state.split){
  if(!adaptive||a+b>cap){
   bypass=true;row[9]++
   row[5]+=2;row[6]+=2*N;row[7]+=100*N;row[8]+=7
   return
  }
  state.split=a+((cap-a-b)>>>1)
  row[10]++;if(adaptive!==2)rebuild=true
 }
 if(bypass){row[11]++;if(bad&&off===0&&N===unit&&!adaptive&&f===4)rebuild=false}
 bypass=false
 if(rebuild){state.lastA=0;state.lastB=state.split;row[12]++}
 const {id,A,lastA,lastB}=state
 let nf=0,nd=0,moved=0,slides=0
 // Move the right class out of the way before the left class grows.
 for(let turn=0;turn<2;turn++){
  const c=!wrong&&state.split>prev?1-turn:turn
  const mask=state.mask[c],pre=state.pre[c],base=c?state.split:0,end=c?lastB:lastA
  const stop=c?cap:state.split
  let ll=cap,lh=0
  let lo=cap,hi=0,loD=cap,hiD=0
  function active(i){
   const v=B[i*4+3]
   return D[i*4]>0&&!(c?v>.5:v<.5)
  }
  if(rebuild){
   mask.fill(0)
   for(let i=0;i<N;i++)if(active(i))mask[i>>>5]|=1<<(i&31)
  }else if(events){
   let m=0,last=c?prev:0,d=base-last
   // Compute all old ranks before mutating either membership or prefix.
   for(let p=0;p<=events;p++){
    const l=p<events?starts[p]:N,x=rank(mask,pre,l)
    // A class-local destination changes when its local rank changes,
    // even if its absolute index did not move in the shared CPU array.
    if(d!==(c?base-prev:0)&&x>last){ll=Math.min(ll,last+d);lh=Math.max(lh,x+d)}
    if(d&&x>last){plan[m++]=last;plan[m++]=x;plan[m++]=d}
    if(p<events){
     last=rank(mask,pre,ends[p])
     d-=last-x
     for(let i=l;i<ends[p];i++)if(active(i))d++
    }
   }
   assert(end+d<=stop)
   function slide(l,r,d){
    lo=Math.min(lo,l+d);hi=Math.max(hi,r+d)
    id.copyWithin(l+d,l,r)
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
  assert(next<=stop)
  if(rebuild){lo=base;hi=next}
  if(rebuild){
   let out=base
   for(let i=0;i<N;i++)if(active(i)){id[out]=i;full[nf++]=out++}
  }else{
   for(let p=0;p<events;p++){
    let out=rank(mask,pre,starts[p])
    ll=Math.min(ll,out);lo=Math.min(lo,out)
    for(let i=starts[p];i<ends[p];i++)if(active(i)){id[out]=i;full[nf++]=out++}
    lh=Math.max(lh,out);hi=Math.max(hi,out)
   }
    for(let w=0;w<W;w++){
     const members=mask[w]
     let x=members&liveBits[w]&~bits[w]
     while(x){
      const bit=x&-x
      const j=pre[w]+pop(members&(bit-1))
      loD=Math.min(loD,j);hiD=Math.max(hiD,j+1)
      nd++
       const i=w*32+31-Math.clz32(bit),x4=4*i,y4=4*j
       for(let k=4;k<6;k++){
        const u=S[k],v=A[k]
        v[y4]=u[x4];v[y4+1]=u[x4+1];v[y4+2]=u[x4+2];v[y4+3]=u[x4+3]
       }
       A[6][j]=S[6][i]
      x&=x-1
     }
    }
  }
  id.fill(-1,next,end)
  if(c)state.lastB=next;else state.lastA=next

  localLo[c]=rebuild?base:ll;localHi[c]=rebuild?next:lh
  onlyLo[c]=loD;onlyHi[c]=hiD
  staticLo[c]=lo;staticHi[c]=hi
  dynLo[c]=Math.min(lo,loD);dynHi[c]=Math.max(hi,hiD)
  if(next>base){row[5]++;row[6]+=next-base}
  if(hi>lo){row[7]+=(hi-lo)*64;row[8]+=4}
  if(dynHi[c]>dynLo[c]){row[7]+=(dynHi[c]-dynLo[c])*36;row[8]+=3}
 }
 assert(nf<=cap&&nd<=cap)
 copy(full,nf,0)
 row[1]+=nf;row[2]+=nd;row[3]+=moved;row[4]+=slides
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
// Mirror only modeled dirty intervals. Raw bypass uses both shader filters.
function verify(c,pos){
 const {id,A,split,lastA,lastB}=state
 if(bypass){
  for(let i=0;i<N;i++){
   if(D[i*4]<=0||(c?B[i*4+3]>.5:B[i*4+3]<.5))continue
   assert.equal(ids[c][pos],off+i)
   for(let k=0;k<7;k++){
    const w=widths[k]
    for(let j=0;j<w;j++)assert.equal(S[k][w*i+j],ref[c][k][w*pos+j])
   }
   pos++
  }
  return pos
 }
 const base=c?split:0,end=c?lastB:lastA
 for(let j=base;j<end;j++)assert.equal(off+id[j],ids[c][pos+j-base])
 for(let k=0;k<7;k++){
  const w=widths[k],lo=k<4?staticLo[c]:dynLo[c],hi=k<4?staticHi[c]:dynHi[c]
  if(lo<hi){
   assert(lo>=base&&hi<=end)
   mirror[k].set(A[k].subarray(lo*w,hi*w),lo*w)
  }
  const want=Buffer.from(ref[c][k].buffer,pos*w*4,(end-base)*w*4)
  for(const arr of [A,mirror])assert(Buffer.from(arr[k].buffer,arr[k].byteOffset+base*w*4,(end-base)*w*4).equals(want),'attribute '+k)
 }
 return pos+end-base
}
// Two independent devices per strategy and cadence would hide VAO state errors.
// Instead all pages and both classes of one policy share one device.
function receiver(dev,policy,c,period){
 let g=null,base0=-1,size=0,draws=0
 let minS=N,maxS=0,minD=N,maxD=0,force=true
 function skip(){force=true}
 function dispose(){if(g)dev.drop(g);g=null}
 function present(f,totals){
  if(bypass){skip();return}
  const base=c?state.split:0,len=(c?state.lastB:state.lastA)-base
  const extent=c?cap-state.split:state.split
  const change=base0!==base
  const exact=policy==='view',tight=policy==='tight',slide=tight||policy==='pool'
  const room=(tight?cap:poolRecords-origin)-base
  if(policy==='last'){minS=N;maxS=0;minD=N;maxD=0}
  if(policy==='refresh'&&change)force=true
  const rel=policy!=='absolute'&&policy!=='view'
  const l=(rel?localLo[c]:staticLo[c])-base,h=(rel?localHi[c]:staticHi[c])-base
  if(h>l){
   minS=Math.min(minS,l);maxS=Math.max(maxS,h)
   minD=Math.min(minD,l);maxD=Math.max(maxD,h)
  }
  if(onlyHi[c]>onlyLo[c]){
   minD=Math.min(minD,onlyLo[c]-base);maxD=Math.max(maxD,onlyHi[c]-base)
  }
  if(f!==0&&f!==rounds-1&&(f+c+off/unit)%period!==0)return
  if(!len)return
  const fresh=!g||(exact?(change||size!==extent):len>size||(slide&&size>room))
  if(fresh){
   dispose()
   size=exact?extent:Math.min(slide?room:N,N,Math.ceil(len/256)*256)
   g=new T.InstancedBufferGeometry()
   for(let k=0;k<7;k++){
    const w=widths[k]
    const v=(exact||slide)?new Float32Array(state.A[k].buffer,state.A[k].byteOffset+base*4*w,size*w):new Float32Array(size*w)
    const a=new T.InstancedBufferAttribute(v,w).setUsage(T.DynamicDrawUsage)
    if(!slide&&!exact)a.words=new Uint32Array(v.buffer,v.byteOffset,v.length)
    g.setAttribute(names[k],a)
   }
   force=true
  }
  assert(len<=size&&base+len<=cap)
  if(slide&&change&&!fresh){
   for(let k=0;k<7;k++){
    const w=widths[k],a=g.attributes[names[k]]
    const movedView=new Float32Array(state.A[k].buffer,state.A[k].byteOffset+base*4*w,size*w)
    assert.equal(a.array.length,movedView.length)
    a.array=movedView
    totals[3]++
   }
  }
  if(force){minS=minD=0;maxS=maxD=len}
  for(let k=0;k<7;k++){
   const lo=k<4?minS:minD,hi=Math.min(len,k<4?maxS:maxD)
   if(hi<=lo)continue
   const w=widths[k],a=g.attributes[names[k]]
   if(!exact&&!slide){
    a.words.set(state.A[k].subarray((lo+base)*w,(hi+base)*w),lo*w)
    totals[0]+=(hi-lo)*w*4
   }
   if(!fresh){
    a._updateRange.offset=lo*w;a._updateRange.count=(hi-lo)*w
    a.needsUpdate=true
   }
  }
  assert.equal(dev.draw(g,len),len)
  if(!timed)for(let k=0;k<7;k++){
   const w=widths[k],n=len*w*4
   const got=Buffer.from(dev.read(k).buffer,0,n)
   const want=Buffer.from(state.A[k].buffer,state.A[k].byteOffset+base*w*4,n)
   if(!got.equals(want)){
    if(policy==='absolute'||policy==='last'){
     console.log('negative',policy,'frame',f,'page',off,'class',c,'attribute',names[k],'oldBase',base0,'newBase',base)
     process.exit(0)
    }
    throw Error(JSON.stringify({policy,f,off,c,k,base,base0,len,minS,maxS,minD,maxD}))
   }
  }
  totals[1]++
  totals[2]+=len
  minS=minD=N;maxS=maxD=0;force=false;base0=base
 }
 return {present,dispose}
}
return {step,verify,receiver}
}

// Source-only replay. No renderer or external dependencies.
const L=src.split('\n'),part=(i,j)=>L.slice(i-1,j).join('\n')
const declare=[[3,98],[243,354],[411,615],[646,659],[721,851],[902,962],[978,996],[1056,1060],[1243,1251],[2388,2388],[2414,2438],[2754,2754]].map(x=>part(...x)).join('\n')
let init=declare.replace('used = Math.max(used, n + 1);','$& fullMark(n);')
 .replace('Bd.at.iD.array[n * 4] = 0;', '$& fullMark(n);')
 .replace('Bd.tm.array[n] = t;', '$& changed(n);')
 .replace('A[k * 4 + 3] = 2;', '$& changed(k);')
if(mode==='event')init=init.replaceAll('ST[n] = 3;', '$& changed(n);')
let scatter=part(2885,2926)
let note=mode==='raw'?'':mode==='all'?'changed(i);':'if(ST[i]!==3)changed(i);'
if(mode==='guard')note='changed(i);'
if(mode==='guard')scatter=scatter.replace('P[a] = X[b];',`
 if(ST[i]===3&&p[a]===x[b]&&p[a+1]===x[b+1]&&p[a+2]===x[b+2]&&
 r[a]===q[a]&&r[a+1]===q[a+1]&&r[a+2]===q[a+2]&&r[a+3]===q[a+3])continue;
 P[a] = X[b];`)
scatter=scatter.replace('R[a + 3] = Q[a + 3];','$& '+note)
const source=init+`
 const x=new Uint32Array(X.buffer),q=new Uint32Array(Q.buffer),p=S[4],r=S[5]
 const att=i=>({array:new Float32Array(S[i].buffer),_updateRange:{}})
 Bd.at=Object.fromEntries(['iA','iB','iC','iD','iP','iQ'].map((k,j)=>[k,att(j)]))
 Bd.tm=att(6);Bd.tm.array.fill(-1e4);Bd.m=[{geometry:{}},{geometry:{}}]
 Bd.where=()=>null;Bd.lamps=()=>{}
 return {Bd,X,Q,ST,TY,act,loosen,kill,settle,mid,queueCrack,unqueueCrack,draw(){${scatter}},size(){return used}}
}`
let seed=347
const math=Object.create(Math)
math.random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32
const G={level,t:0,cam:{position:{x:0,y:10,z:0}}}
const V3=()=>({set(x,y,z){Object.assign(this,{x,y,z});return this}})
function hashI(i,j,k=0){
 let n=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(k|0,974634777)
 n=Math.imul(n^(n>>>13),1274126177)
 n=Math.imul(n^(n>>>15),2246822519)
 return ((n^(n>>>16))>>>0)/4294967296
}
const nop=()=>{}
const env={G,GY:4,HX:-8192,HS:16384,City:{shaders:{},grid:[],forget:nop,mark:nop},Rf:{drop:nop},
 Sh:{k:{}},Of:{room:()=>[]},Gd:{on:false},V3,hashI,Math:math,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),mix:(a,b,t)=>a+(b-a)*t,
 S,fullMark(i){bits[i>>>5]|=1<<(i&31)},changed(i){liveBits[i>>>5]|=1<<(i&31)}}
const sim=Function(...Object.keys(env),source)(...Object.values(env))
const {Bd,X,Q,ST,TY,act,mid,loosen,kill,settle}=sim
const jobs=[],standing=[]
function build(){
 let counts=[0,0]
 for(let k=0;Math.min(...counts)<N*.115;k++){
  const h=+(counts[1]<counts[0]),side=h?16:26
  const r={A:new Float32Array([k%12*26,Math.floor(k/12)*26,side,side]),B:new Float32Array([h?8.7:30,.25,.381,h?0:1]),Y:[4]}
  const T=Bd.smash([0,0,0,0,0,0,0,r,0],{y:8})
  assert(T&&T.left===T.cs.length);counts[h]+=T.left
  for(let i=0;i<T.cs.length;i++)jobs.push([T,i])
  assert(k<1000)
 }
 for(let j=jobs.length-1;j>0;j--){
  const k=Math.floor(math.random()*(j+1));[jobs[k],jobs[j]]=[jobs[j],jobs[k]]
 }
}
build()
let ix=0,waiting=[],flight=[],rest=[],opens=0,holes=0
function expand(){
 const [T,c]=jobs[ix++]
 if(!Bd.open(T,c))return
 const E=T.el.get(c)
 opens++
 for(const n of E.e)standing.push(n)
}
function advance(f){
 G.t=f/60
 if(!f)while(sim.size()<N*.72&&ix<jobs.length)expand()
 if(f===1){
  // Trigger the real wall/column edits and internal holes after expansion.
  for(const T of Bd.L){
   const p=mid(T,Math.floor(T.cs.length/2),V3())
   Bd.stage(T,p,3,{x:p.x+5,z:p.z})
  }
  const unique=[...new Set(standing)].filter(n=>ST[n]===1)
  for(let j=0;j<unique.length;j++){
   const n=unique[j]
   if(j%4===0)continue
   waiting.push(n)
  }
 }
 if(f>=1&&f<=16){
  const quota=bounded?Math.ceil(waiting.length/(17-f)):waiting.length
  for(let i=0;i<quota;i++){const n=waiting.pop();loosen(n,1,-1,0,1);flight.push(n)}
 }
 if(f>=2&&f<=21){
  const count=Math.ceil(flight.length/(bounded?Math.min(3,22-f):22-f))
  for(let j=0;j<count;j++){
   const n=flight.pop()
   X[n*3+1]=4.5
   if(j%9===0)sim.queueCrack(n)
   settle(n);rest.push(n)
   sim.unqueueCrack(n)
  }
 }
 if(f>=22&&f<110){
  // Reuse freed holes through the real allocator.
  for(let j=0;j<Math.ceil(N/3500)&&rest.length;j++){
   const n=rest.pop();kill(n);holes++
  }
  if(f%4===0&&ix<jobs.length)expand()
  for(let j=0;j<Math.floor(N/300)&&rest.length;j++){
   const n=rest.pop();loosen(n,1,-1,0,1);flight.push(n)
  }
  while(flight.length>Math.floor(N/60)){
   const n=flight.shift();X[n*3]+=0.125;settle(n);rest.unshift(n)
  }
 }
 for(const n of flight){X[n*3]+=0.03125;Q[n*4+1]=f/256;Q[n*4+3]=Math.sqrt(1-(f/256)**2)}
 // Scripted pose stream with explicit refresh, no integration or act budget.
 act.length=0;Bd.fin=1;Bd.dirty=0
}
const layouts=[]
function layout(size,adaptive,pad=0){
 const pages=[]
 for(let i=0;i<N;i+=size)pages.push(page(i,Math.min(size,N-i),adaptive,pad))
 layouts.push({name:size+(adaptive===2?'s':adaptive?'a':'f')+(pad?'+'+pad:''),pages,rows:[]})
}
const unit=[1024,2048,8192][level]
layout(unit,2)
const negative=process.argv.includes('--absolute')?'absolute':process.argv.includes('--last')?'last':''
const policies=negative?[[negative,negative==='last'?4:1]]:[['view',1],['pool',1],['tight',1],['relative',1],['view',4],['pool',4],['tight',4],['relative',4]]
if(timed)assert(!negative)
const trials=policies.filter(([,p])=>!timed||p===1).map(([policy,period])=>{
 const dev=device(),totals=[0,0,0,0],rows=[]
 const clients=layouts[0].pages.flatMap(p=>[0,1].map(c=>p.receiver(dev,policy,c,period)))
 return {policy,period,dev,totals,clients,rows,us:[]}
})
function check(o,cnt){
 for(let c=0;c<2;c++){
  let p=0
  for(const a of o.pages)p=a.verify(c,p)
  assert.equal(p,cnt[c])
 }
}
const times=[]
const rounds=swing?240:stress?16:132
function forced(f){
 // Page 0: nearly full, one over class quota, two over total, and back.
 const m=Math.ceil(unit*9/16)
 if([0,1,2,4,7,9,11,13].includes(f)){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[i*4+3]=i<([1,2,4].includes(f)?m+(f===2?3:1):unit/2)?1:0
   if(f===7||f===9||f===11){
    const dual=unit/8+(f===7?0:f===9?2:4)
    B[i*4+3]=i<dual?.5:(i-dual)%2
   }
   bits[i>>>5]|=1<<(i&31)
  }
 }
 if(f===3||f===10){
  S[4][7]^=777
  liveBits[0]|=2
 }
 if(f===4||f===13){
  // Recover exactly the previous layout without re-reporting unchanged slots 0 and 1.
  bits[0]&=~3
  for(let i=0;i<unit;i++)B[i*4+3]=i<unit/2?1:0
  if(f===13)for(let i=0;i<unit;i++)B[i*4+3]=i<unit/8?.5:(i-unit/8)%2
 }
}
// Oscillating class demand near the joint capacity, across the first page.
// Leave exactly 1/8 of page slots in both classes (Float32 rounding).
function oscillate(f){
 const dual=plain?0:unit>>>3,center=(unit+dual)>>>1
 if(f===0){
  for(let i=0;i<unit;i++){
   D[i*4]=1
   B[4*i+3]=i<dual?.5+2**-27:i<center?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 const delta=(plain?unit/16:0)+[1,8,32,33,64][Math.floor(f/48)]
 const l=center-delta,r=center+delta
 for(let i=l;i<r;i++){
  B[4*i+3]=(f&1)?0:1
  bits[i>>>5]|=1<<(i&31)
 }
 // prevent carryover on transitions and keep inactive indices stationary
 if(!(f%48)){
  for(let i=center-unit/16-64;i<center+unit/16+64;i++){
   B[i*4+3]=i<center+delta?1:0
   bits[i>>>5]|=1<<(i&31)
  }
 }
 for(let j=0;j<16;j++){
  const i=(j*29+3)%(unit>>>3)
  S[4][i*4]=f+j
  liveBits[i>>>5]|=1<<(i&31)
 }
}
// High occupancy variation, includes class flips, holes, two-class records,
// word edges, source page boundaries and the final partial page.
function fuzzFrame(f){
 let z=(f+1)*747
 const rnd=()=> (z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296
 for(let base=0;base<N;base+=unit){
  const len=Math.min(unit,N-base),block=(f+(base/unit)*7)%61
  const n=block===0?len:block===18?Math.floor(len*.4):block===33?Math.floor(len*.25):9
  for(let k=0;k<n;k++){
   const i=base+(n===len?k:k<5?[0,31,32,len-2,len-1][k]:Math.floor(rnd()*len))
   D[4*i]=block===50||rnd()<.015?0:1
   B[4*i+3]=rnd()<(block<18?.04:block<33?.83:.003)?.5:+(rnd()<(block%6<3?.96:.03))
   S[0][4*i]=f*100000+i
   bits[i>>>5]|=1<<(i&31)
  }
  for(let k=0;k<20;k++){
   const i=base+Math.floor(rnd()*len)
   S[5][4*i]=i+f
   liveBits[i>>>5]|=1<<(i&31)
  }
 }
}
for(let f=0;f<rounds;f++){
 if((!stress&&!swing&&!fuzz)||f===0)advance(f)
 const s=performance.now()
 if((!stress&&!swing&&!fuzz)||!f)sim.draw()
 times.push(Math.round((performance.now()-s)*1000))
 if(fuzz)fuzzFrame(f);else if(swing)oscillate(f);else if(stress)forced(f)
 for(let j=0;j<layouts.length;j++){
  const o=layouts[(f+(reverse?layouts.length-1-j:j))%layouts.length]
  const row=Array(13).fill(0),t=performance.now()
  for(const a of o.pages)a.step(f,row)
  row[0]=Math.round((performance.now()-t)*1000)
  o.rows.push(row)
 }
 const cnt=timed?null:reference()
 for(const o of layouts){
  if(!timed)check(o,cnt)
  for(let j=0;j<trials.length;j++){
   const v=trials[(f+(reverse?trials.length-1-j:j))%trials.length]
   const before=v.dev.stats(),t=v.totals.slice()
   const begin=performance.now()
   for(const x of v.clients)x.present(f,v.totals)
   v.us.push(Math.round((performance.now()-begin)*1000))
   const end=v.dev.stats()
   v.rows.push([...end.map((n,i)=>i<4?n-before[i]:n),...v.totals.map((n,i)=>n-t[i]),o.rows.at(-1)[9],o.rows.at(-1)[10]])
  }
 }
 bits.fill(0);liveBits.fill(0)
}
assert(!negative)
for(const v of trials){
 const {rows,policy,period}=v
 if(timed)console.log('microseconds',policy,JSON.stringify(v.us))
 else console.log('raw',policy,period,JSON.stringify(rows))
 for(const [lo,hi] of [[0,rounds],...(swing?[[8,48],[200,240]]:stress?[]:[[22,110],[110,132]])]){
  const r=rows.slice(lo,hi)
  const stats=r.reduce((a,b)=>b.map((x,i)=>i===4||i===5?Math.max(a[i],x):a[i]+x),Array(12).fill(0))
  console.log('total',N,policy,period,lo,hi,...stats)
 }
 for(const x of v.clients)x.dispose()
 assert.equal(v.dev.stats()[4],0)
}
console.log(timed?'timed':'checked',N,rounds,trials.length)

}
function logs(){return 'H4sIAAAAAAACA+y9TY8mSZKkd59fkVgeeGBOj9u32QJ94GFBEiABYncBHgZ7qOnOma5FdVWzqnpmlr+eJo+ovREZGRlZPd09X+WorMyIeD3Mzd3N1VRFRUV/+ctfvvubD9/+6jfXX/7l9x/+/sP3P3z4xY//+OO7X/7yl3/x97n+Yv+53n3z9be//8d3/9jrX/yXX33/9e9+/OHdf/ib33/9za//6sfffP/hwy/++w//4d1X3/764x/+9utv/cH3H979+sPvvv/wq69+/PDrd//w9Y+/efd9atf/8p7f+Yevv/lmT+Dd9x9++93fP33er1+8+7+/+fDVDx/e/X7//5/+y7v/67tf//6bDz+8++77d1998+OH77/96sev//7DD//x3W9+/PF3P/zHv/Jp//sPv/ju+7/7q19/96sf/urrb3/94R9/8Zsff/vN//Tbr779/Vff/NWHb/cPf/x+j/SrH7/+7tu/+j++/eHHr7755it98xfff/jh6//vw7v/+r//5//0n37x/3z4m//t//xff/zx+6//5vc/6iz/9Tcf3vH5d3/77sf99d/8/m//9sOeyjnkf/5hX+n3X/2P88Gvv9tz/fa7H9/99qsff/UbfuW777/+u6+//eobxvnFu/+s83397d99MtQP7772r/7w+9/97rvv9137xZ7c77756lf7/jyO4k599/sf95374cOPP2qgv/vw3W8//Pj9/3j3q69+927uD/7f33/4QTc95b/4233Yb56O2D/57de/+v67Hz786rtvf/3Du7//+sM/vPvrXOd6n69a3q/Z36c50vsx3qfret8Hf8r7lPL7vHp939b7Ot6X+b7U9zW/379T9rf68H0ufDHf9z3IHmDM9zPv36z8drr2kPvDld6v/L6390M/2/9cGi3lPdb1vvb3Jen7tvb/+6v94T7h0nz2CfXZeN+qDi15fz73KdNo+tGoe05F082abirv89DRub3PaV/U+9H23PcE9nf+k/r7XPXJ/rV9ovj5nlHhC64mDQ7LDOp7sr8v/Gh/sS+O88Rh4/2exL4TPWuEPfPe9z249KM9e52ycejS3/v2aNB6/sz4Il8MPvi28PPMn/3tNf/bX/z43V687/p1XX586d31LpX8Ll159pzyu7xWfzcu/WmD4+Kffdx+hvu73Gd5p+/LK6PlPVTav51zTqm/2yPub/Z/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'}
